import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { ArrowLeft, Plus, FileText, MoreVertical, Trash2, Edit2, Share2 } from 'lucide-react';

export default function Notebook() {
  const { notebookId } = useParams<{ notebookId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareUsername, setShareUsername] = useState('');
  const [sharePermission, setSharePermission] = useState<'view' | 'edit'>('view');
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const { data: notebook, isLoading } = useQuery({
    queryKey: ['notebook', notebookId],
    queryFn: () => api.getNotebook(notebookId!),
    enabled: !!notebookId,
  });

  const createSectionMutation = useMutation({
    mutationFn: (title: string) => api.createSection(notebookId!, title),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notebook', notebookId] });
      setNewSectionTitle('');
    },
  });

  const updateSectionMutation = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) =>
      api.updateSection(id, title),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notebook', notebookId] });
      setEditingSection(null);
    },
  });

  const deleteSectionMutation = useMutation({
    mutationFn: (id: string) => api.deleteSection(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notebook', notebookId] });
      setMenuOpen(null);
    },
  });

  const createPageMutation = useMutation({
    mutationFn: ({ sectionId, title }: { sectionId: string; title: string }) =>
      api.createPage(sectionId, title),
    onSuccess: (newPage) => {
      queryClient.invalidateQueries({ queryKey: ['notebook', notebookId] });
      navigate(`/pages/${newPage.id}`);
    },
  });

  const shareMutation = useMutation({
    mutationFn: ({ username, permission }: { username: string; permission: 'view' | 'edit' }) =>
      api.shareNotebook(notebookId!, username, permission),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notebook', notebookId] });
      setShowShareModal(false);
      setShareUsername('');
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!notebook) {
    return <div className="text-center py-16 text-gray-500">Notebook not found</div>;
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => navigate('/')}
          className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900">{notebook.title}</h1>
          {notebook.description && (
            <p className="text-gray-500 mt-1">{notebook.description}</p>
          )}
        </div>
        <button
          onClick={() => setShowShareModal(true)}
          className="flex items-center gap-2 px-4 py-2 text-indigo-600 border border-indigo-600 rounded-lg font-medium hover:bg-indigo-50 transition"
        >
          <Share2 size={18} />
          Share
        </button>
      </div>

      <div className="space-y-6">
        {notebook.sections.map((section: any) => (
          <div key={section.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
              {editingSection === section.id ? (
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onBlur={() => updateSectionMutation.mutate({ id: section.id, title: editTitle })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      updateSectionMutation.mutate({ id: section.id, title: editTitle });
                    }
                  }}
                  className="flex-1 px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500"
                  autoFocus
                />
              ) : (
                <h2 className="font-semibold text-gray-900">{section.title}</h2>
              )}
              <div className="relative">
                <button
                  onClick={() => setMenuOpen(menuOpen === section.id ? null : section.id)}
                  className="p-1 text-gray-400 hover:text-gray-600 rounded transition"
                >
                  <MoreVertical size={18} />
                </button>
                {menuOpen === section.id && (
                  <div className="absolute right-0 mt-1 w-32 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-10">
                    <button
                      onClick={() => {
                        setEditingSection(section.id);
                        setEditTitle(section.title);
                        setMenuOpen(null);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                    >
                      <Edit2 size={14} />
                      Rename
                    </button>
                    <button
                      onClick={() => deleteSectionMutation.mutate(section.id)}
                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="p-4">
              {section.pages.length > 0 ? (
                <div className="space-y-2">
                  {section.pages.map((page: any) => (
                    <button
                      key={page.id}
                      onClick={() => navigate(`/pages/${page.id}`)}
                      className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-50 rounded-lg transition group"
                    >
                      <FileText size={18} className="text-gray-400 group-hover:text-indigo-600" />
                      <span className="flex-1">{page.title}</span>
                      <span className="text-xs text-gray-400">
                        {new Date(page.updatedAt).toLocaleDateString()}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-sm py-4 text-center">No pages yet</p>
              )}

              <button
                onClick={() => {
                  const title = prompt('Page title:');
                  if (title) {
                    createPageMutation.mutate({ sectionId: section.id, title });
                  }
                }}
                className="w-full mt-3 flex items-center justify-center gap-2 px-4 py-2 text-sm text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
              >
                <Plus size={16} />
                Add Page
              </button>
            </div>
          </div>
        ))}

        <div className="bg-gray-100 rounded-xl p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (newSectionTitle.trim()) {
                createSectionMutation.mutate(newSectionTitle);
              }
            }}
            className="flex gap-3"
          >
            <input
              type="text"
              value={newSectionTitle}
              onChange={(e) => setNewSectionTitle(e.target.value)}
              placeholder="New section name..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={!newSectionTitle.trim() || createSectionMutation.isPending}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 transition"
            >
              Add Section
            </button>
          </form>
        </div>
      </div>

      {showShareModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl w-full max-w-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Share Notebook</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (shareUsername.trim()) {
                  shareMutation.mutate({ username: shareUsername, permission: sharePermission });
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                <input
                  type="text"
                  value={shareUsername}
                  onChange={(e) => setShareUsername(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Enter username"
                  autoFocus
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Permission</label>
                <select
                  value={sharePermission}
                  onChange={(e) => setSharePermission(e.target.value as 'view' | 'edit')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="view">Can view</option>
                  <option value="edit">Can edit</option>
                </select>
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowShareModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={shareMutation.isPending}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50"
                >
                  {shareMutation.isPending ? 'Sharing...' : 'Share'}
                </button>
              </div>
            </form>

            {notebook.shares.length > 0 && (
              <div className="mt-6 border-t border-gray-200 pt-4">
                <h3 className="text-sm font-medium text-gray-700 mb-2">Shared with</h3>
                <div className="space-y-2">
                  {notebook.shares.map((share: any) => (
                    <div key={share.id} className="flex items-center justify-between py-2">
                      <div>
                        <span className="text-gray-900">{share.sharedWith.username}</span>
                        <span className="ml-2 text-xs text-gray-500">({share.permission})</span>
                      </div>
                      <button
                        onClick={() => api.unshareNotebook(notebookId!, share.sharedWithId)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
