import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import * as Y from 'yjs';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/collab',
})
export class CollabGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private docs = new Map<string, Y.Doc>();
  private users = new Map<string, Map<string, Set<string>>>();

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
    this.users.forEach((pageUsers, pageId) => {
      pageUsers.forEach((clients, userId) => {
        clients.delete(client.id);
        if (clients.size === 0) {
          clients.delete(userId);
          this.server.to(pageId).emit('page:users', this.getPageUsers(pageId));
        }
      });
    });
  }

  @SubscribeMessage('page:join')
  handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { pageId: string; userId: string },
  ) {
    const { pageId, userId } = data;
    client.join(pageId);

    if (!this.users.has(pageId)) {
      this.users.set(pageId, new Map());
    }

    const pageUsers = this.users.get(pageId);
    if (!pageUsers.has(userId)) {
      pageUsers.set(userId, new Set());
    }
    pageUsers.get(userId).add(client.id);

    const doc = this.getDoc(pageId);
    const state = Y.encodeStateAsUpdate(doc);

    client.emit('page:sync', Buffer.from(state).toString('base64'));
    this.server.to(pageId).emit('page:users', this.getPageUsers(pageId));

    return { success: true };
  }

  @SubscribeMessage('page:leave')
  handleLeave(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { pageId: string; userId: string },
  ) {
    const { pageId, userId } = data;
    client.leave(pageId);

    const pageUsers = this.users.get(pageId);
    if (pageUsers) {
      const userClients = pageUsers.get(userId);
      if (userClients) {
        userClients.delete(client.id);
        if (userClients.size === 0) {
          pageUsers.delete(userId);
        }
      }
      this.server.to(pageId).emit('page:users', this.getPageUsers(pageId));
    }

    return { success: true };
  }

  @SubscribeMessage('page:update')
  handleUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { pageId: string; update: string; userId: string },
  ) {
    const { pageId, update, userId } = data;

    const doc = this.getDoc(pageId);
    const updateBuffer = Buffer.from(update, 'base64');

    Y.applyUpdate(doc, new Uint8Array(updateBuffer));

    client.to(pageId).emit('page:update', { update, userId });

    return { success: true };
  }

  private getDoc(pageId: string): Y.Doc {
    if (!this.docs.has(pageId)) {
      this.docs.set(pageId, new Y.Doc());
    }
    return this.docs.get(pageId);
  }

  private getPageUsers(pageId: string) {
    const pageUsers = this.users.get(pageId);
    if (!pageUsers) return [];
    return Array.from(pageUsers.keys());
  }
}
