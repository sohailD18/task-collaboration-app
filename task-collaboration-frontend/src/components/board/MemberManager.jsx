import { useState, useEffect } from 'react';
import { UserPlus, UserMinus, Mail, Shield, X } from 'lucide-react';
import { boardsAPI, usersAPI } from '../../services/api';
import { showSuccess, showError, confirmDelete } from '../../utils/toast';
import { useAuth } from '../../context/AuthContext';
import SearchableDropdown from '../common/SearchableDropdown';

const ROLES = [
  { value: 'admin', label: 'Admin', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200' },
  { value: 'member', label: 'Member', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' },
  { value: 'viewer', label: 'Viewer', color: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200' },
];

export default function MemberManager({ boardId, onUpdate, onClose }) {
  const { user: currentUser } = useAuth();
  const [members, setMembers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newMember, setNewMember] = useState(null);
  const [newMemberRole, setNewMemberRole] = useState('member');
  const [searchLoading, setSearchLoading] = useState(false);

  useEffect(() => {
    fetchMembers();
  }, [boardId]);

  const fetchMembers = async () => {
    try {
      const response = await boardsAPI.getMembers(boardId);
      setMembers(response.data.results || response.data);
    } catch (error) {
      showError(error, 'Failed to fetch members');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUserSearch = async (query) => {
    setSearchLoading(true);
    try {
      const response = await usersAPI.search(query);
      console.log('Search response for query "' + query + '":', response.data);
      // Return the results array from the paginated response
      return response.data.results || [];
    } catch (error) {
      console.error('Search error:', error);
      showError(error, 'Failed to search users');
      return [];
    } finally {
      setSearchLoading(false);
    }
  };

  const handleUserSelect = (user) => {
    setNewMember(user);
  };

  const getCurrentUserRole = () => {
    const currentMember = members.find((m) =>
      (m.user_id === currentUser?.id) || (m.user?.id === currentUser?.id)
    );
    return currentMember?.role || 'viewer';
  };

  const canManageMembers = () => {
    const role = getCurrentUserRole();
    return role === 'owner' || role === 'admin';
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newMember) return;

    setIsAdding(true);
    try {
      await boardsAPI.addMember(boardId, {
        user_id: newMember.id,
        role: newMemberRole,
      });
      showSuccess('Member added successfully');
      setNewMember(null);
      setNewMemberRole('member');
      setShowAddForm(false);
      fetchMembers();
      onUpdate();
    } catch (error) {
      showError(error, 'Failed to add member');
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemoveMember = async (member) => {
    if (member.role === 'owner') {
      showError({ message: 'Cannot remove the board owner' }, 'Cannot remove owner');
      return;
    }

    const confirmed = await confirmDelete(member.full_name || member.email, {
      text: 'Remove this member from the board?',
    });

    if (!confirmed) return;

    try {
      await boardsAPI.removeMember(boardId, member.id);
      showSuccess('Member removed successfully');
      fetchMembers();
      onUpdate();
    } catch (error) {
      showError(error, 'Failed to remove member');
    }
  };

  const getRoleBadge = (role) => {
    const roleConfig = ROLES.find((r) => r.value === role);
    if (!roleConfig) return null;

    return (
      <span
        className={`px-2 py-1 text-xs font-medium rounded-full ${
          role === 'owner'
            ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
            : roleConfig.color
        }`}
      >
        {role === 'owner' ? 'Owner' : roleConfig.label}
      </span>
    );
  };

  const getAvatar = (member) => {
    const name = member.full_name || member.email || 'U';
    const initial = name.charAt(0).toUpperCase();
    const colors = [
      'bg-indigo-500',
      'bg-purple-500',
      'bg-pink-500',
      'bg-blue-500',
      'bg-green-500',
      'bg-yellow-500',
      'bg-red-500',
    ];
    const colorIndex = (member.user_id || member.id) % colors.length;

    return (
      <div
        className={`w-10 h-10 rounded-full ${colors[colorIndex]} flex items-center justify-center text-white font-medium`}
      >
        {initial}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const canManage = canManageMembers();

  return (
    <div className="p-6">
      {/* Members List */}
      <div className="space-y-3">
        {members.map((member) => (
          <div
            key={member.id}
            className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg"
          >
            <div className="flex items-center gap-3">
              {getAvatar(member)}
              <div>
                <div className="font-medium text-gray-900 dark:text-white">
                  {member.full_name || member.email}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <Mail className="w-3 h-3" />
                  {member.email}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {getRoleBadge(member.role)}
              {canManage && member.role !== 'owner' && (
                <button
                  onClick={() => handleRemoveMember(member)}
                  className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition"
                  title="Remove member"
                >
                  <UserMinus className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add Member Form */}
      {canManage && (
        <div className="mt-6">
          {!showAddForm ? (
            <button
              onClick={() => setShowAddForm(true)}
              className="w-full px-4 py-3 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg hover:border-indigo-500 dark:hover:border-indigo-400 transition flex items-center justify-center gap-2 text-gray-600 dark:text-gray-400"
            >
              <UserPlus className="w-5 h-5" />
              Add Member
            </button>
          ) : (
            <form onSubmit={handleAddMember} className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 mb-2">
                <Shield className="w-4 h-4" />
                <span>Search for a user to add to the board</span>
              </div>

              {/* Searchable Dropdown for User Search */}
              <SearchableDropdown
                onSearch={handleUserSearch}
                onSelect={handleUserSelect}
                placeholder="Search by name, email, or ID..."
                loading={searchLoading}
                noResultsText="No users found"
                minQueryLength={2}
              />

              {/* Selected User Display */}
              {newMember && (
                <div className="p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-indigo-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                      {newMember.full_name
                        ? newMember.full_name.charAt(0).toUpperCase()
                        : newMember.email.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-indigo-900 dark:text-indigo-100">
                        {newMember.full_name || newMember.email}
                      </div>
                      {newMember.full_name && (
                        <div className="text-xs text-indigo-600 dark:text-indigo-300">
                          {newMember.email}
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewMember(null)}
                    className="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                    title="Remove selection"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <select
                value={newMemberRole}
                onChange={(e) => setNewMemberRole(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
              >
                {ROLES.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={isAdding || !newMember}
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition disabled:opacity-50"
                >
                  {isAdding ? 'Adding...' : 'Add Member'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setNewMember(null);
                    setNewMemberRole('member');
                  }}
                  className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {!canManage && (
        <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
          <p className="text-sm text-yellow-800 dark:text-yellow-200">
            Only board owners and admins can manage members.
          </p>
        </div>
      )}
    </div>
  );
}
