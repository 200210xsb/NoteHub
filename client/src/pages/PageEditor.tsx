import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { common, createLowlight } from 'lowlight';
import { api } from '../lib/api';
import { useAuthStore } from '../stores/auth';
import { io, Socket } from 'socket.io-client';
import * as Y from 'yjs';
import {
  ArrowLeft, Bold, Italic, Strikethrough, Code, List, ListOrdered,
  Quote, Minus, Undo, Redo, Image as ImageIcon, Table as TableIcon,
  Heading1, Heading2, Heading3, Users, MessageSquare, Send
} from 'lucide-react';

const lowlight = createLowlight(common);

export default function PageEditor() {
  const { pageId } = useParams<{ pageId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [title, setTitle] = useState('');
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connectedUsers, setConnectedUsers] = useState<string[]>([]);

  const { data: page, isLoading } = useQuery({
    queryKey: ['page', pageId],
    queryFn: () => api.getPage(pageId!),
    enabled: !!pageId,
  });

  const { data: comments } = useQuery({
    queryKey: ['comments', pageId],
    queryFn: () => api.getComments(pageId!),
    enabled: !!pageId && showComments,
  });

  const updateMutation = useMutation({
    mutationFn: (data: { title: string; content: object }) =>
      api.updatePage(pageId!, data.title, data.content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['page', pageId] });
    },
  });

  const createCommentMutation = useMutation({
    mutationFn: (content: string) => api.createComment(pageId!, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', pageId] });
      setNewComment('');
    },
  });

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ codeBlock: false }),
      Image,
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      CodeBlockLowlight.configure({ lowlight }),
    ],
    content: '',
    editorProps: {
      attributes: {
        class: 'prose prose-indigo max-w-none focus:outline-none min-h-[500px] px-8 py-6',
      },
    },
  });

  useEffect(() => {
    if (page && editor) {
      setTitle(page.title);
      if (page.content && typeof page.content === 'object') {
        editor.commands.setContent(page.content);
      }
    }
  }, [page, editor]);

  useEffect(() => {
    if (!pageId || !user) return;

    const ydoc = new Y.Doc();
    const newSocket = io('/collab', {
      path: '/socket.io',
      transports: ['websocket'],
    });

    newSocket.on('connect', () => {
      newSocket.emit('page:join', { pageId, userId: user.id });
    });

    newSocket.on('page:sync', (state: string) => {
      const update = Uint8Array.from(atob(state), c => c.charCodeAt(0));
      Y.applyUpdate(ydoc, update);
    });

    newSocket.on('page:update', ({ update, userId }: { update: string; userId: string }) => {
      if (userId !== user.id) {
        const updateArray = Uint8Array.from(atob(update), c => c.charCodeAt(0));
        Y.applyUpdate(ydoc, updateArray);
      }
    });

    newSocket.on('page:users', (users: string[]) => {
      setConnectedUsers(users);
    });

    const updateHandler = () => {
      const state = Y.encodeStateAsUpdate(ydoc);
      const base64 = btoa(String.fromCharCode(...state));
      newSocket.emit('page:update', { pageId, update: base64, userId: user.id });
      updateMutation.mutate({
        title,
        content: editor?.getJSON() || {},
      });
    };

    ydoc.on('update', updateHandler);

    setSocket(newSocket);

    return () => {
      newSocket.emit('page:leave', { pageId, userId: user.id });
      newSocket.disconnect();
      ydoc.destroy();
    };
  }, [pageId, user]);

  const handleSave = useCallback(() => {
    if (editor) {
      updateMutation.mutate({
        title,
        content: editor.getJSON(),
      });
    }
  }, [editor, title, updateMutation]);

  useEffect(() => {
    const interval = setInterval(() => {
      handleSave();
    }, 30000);

    return () => clearInterval(interval);
  }, [handleSave]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!page) {
    return <div className="text-center py-16 text-gray-500">Page not found</div>;
  }

  return (
    <div className="flex gap-6 h-[calc(100vh-120px)]">
      <div className="flex-1 bg-white rounded-xl border border-gray-200 flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition"
          >
            <ArrowLeft size={20} />
          </button>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleSave}
            className="flex-1 text-xl font-semibold text-gray-900 bg-transparent border-none focus:outline-none focus:ring-0"
            placeholder="Page title..."
          />
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Users size={16} />
            {connectedUsers.length > 0 && (
              <span>{connectedUsers.length} editing</span>
            )}
          </div>
          <button
            onClick={() => setShowComments(!showComments)}
            className={`p-2 rounded-lg transition ${showComments ? 'bg-indigo-100 text-indigo-600' : 'text-gray-500 hover:bg-gray-100'}`}
          >
            <MessageSquare size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-auto">
          <div className="border-b border-gray-200 px-4 py-2 flex items-center gap-1 flex-wrap">
            <ToolbarButton
              onClick={() => editor?.chain().focus().toggleBold().run()}
              active={editor?.isActive('bold')}
              title="Bold"
            >
              <Bold size={18} />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor?.chain().focus().toggleItalic().run()}
              active={editor?.isActive('italic')}
              title="Italic"
            >
              <Italic size={18} />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor?.chain().focus().toggleStrike().run()}
              active={editor?.isActive('strike')}
              title="Strikethrough"
            >
              <Strikethrough size={18} />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor?.chain().focus().toggleCode().run()}
              active={editor?.isActive('code')}
              title="Code"
            >
              <Code size={18} />
            </ToolbarButton>

            <div className="w-px h-6 bg-gray-300 mx-1" />

            <ToolbarButton
              onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
              active={editor?.isActive('heading', { level: 1 })}
              title="Heading 1"
            >
              <Heading1 size={18} />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
              active={editor?.isActive('heading', { level: 2 })}
              title="Heading 2"
            >
              <Heading2 size={18} />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
              active={editor?.isActive('heading', { level: 3 })}
              title="Heading 3"
            >
              <Heading3 size={18} />
            </ToolbarButton>

            <div className="w-px h-6 bg-gray-300 mx-1" />

            <ToolbarButton
              onClick={() => editor?.chain().focus().toggleBulletList().run()}
              active={editor?.isActive('bulletList')}
              title="Bullet List"
            >
              <List size={18} />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor?.chain().focus().toggleOrderedList().run()}
              active={editor?.isActive('orderedList')}
              title="Numbered List"
            >
              <ListOrdered size={18} />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor?.chain().focus().toggleBlockquote().run()}
              active={editor?.isActive('blockquote')}
              title="Quote"
            >
              <Quote size={18} />
            </ToolbarButton>

            <div className="w-px h-6 bg-gray-300 mx-1" />

            <ToolbarButton
              onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
              active={editor?.isActive('codeBlock')}
              title="Code Block"
            >
              <Code size={18} />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor?.chain().focus().setHorizontalRule().run()}
              title="Horizontal Rule"
            >
              <Minus size={18} />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => {
                const url = prompt('Image URL:');
                if (url) editor?.chain().focus().setImage({ src: url }).run();
              }}
              title="Insert Image"
            >
              <ImageIcon size={18} />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
              title="Insert Table"
            >
              <TableIcon size={18} />
            </ToolbarButton>

            <div className="w-px h-6 bg-gray-300 mx-1" />

            <ToolbarButton
              onClick={() => editor?.chain().focus().undo().run()}
              title="Undo"
            >
              <Undo size={18} />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor?.chain().focus().redo().run()}
              title="Redo"
            >
              <Redo size={18} />
            </ToolbarButton>
          </div>

          <EditorContent editor={editor} />
        </div>
      </div>

      {showComments && (
        <div className="w-80 bg-white rounded-xl border border-gray-200 flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
            <h3 className="font-semibold text-gray-900">Comments</h3>
          </div>

          <div className="flex-1 overflow-auto p-4 space-y-4">
            {comments?.length === 0 && (
              <p className="text-center text-gray-400 text-sm py-8">No comments yet</p>
            )}
            {comments?.map((comment: any) => (
              <div key={comment.id} className="bg-gray-50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-sm text-gray-900">{comment.author.username}</span>
                  <span className="text-xs text-gray-400">
                    {new Date(comment.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-gray-700">{comment.content}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (newComment.trim()) {
                createCommentMutation.mutate(newComment);
              }
            }}
            className="p-4 border-t border-gray-200"
          >
            <div className="flex gap-2">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={!newComment.trim() || createCommentMutation.isPending}
                className="p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition"
              >
                <Send size={16} />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function ToolbarButton({
  onClick,
  active,
  title,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`p-2 rounded transition ${
        active ? 'bg-indigo-100 text-indigo-600' : 'text-gray-500 hover:bg-gray-100'
      }`}
    >
      {children}
    </button>
  );
}
