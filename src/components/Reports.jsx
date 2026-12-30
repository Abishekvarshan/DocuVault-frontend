import React, { useState } from 'react';
import { api } from '../api.js';
import { Empty, ErrorBox, Spinner, formatDate, useLoad, useToast } from '../ui.jsx';
import Viewer from './Viewer.jsx';
import '../css/Reports.css';

const FOLDER_DOCUMENT_CAPACITY = 1400;
const uploadedAt = (doc) => doc.uploadDate || doc.createdAt;
const folderLabel = (code, name) => [code, name].filter(Boolean).join(' ');
const dateKey = (value) => {
  if (!value) return '';
  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};
const todayKey = () => dateKey(new Date());
const matches = (query, ...values) =>
  values.join(' ').toLowerCase().includes(query.trim().toLowerCase());
const initials = (name = '') =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || '?';

export default function Reports() {
  const toast = useToast();
  const base = useLoad(() => api('/admin/reports'), []);
  const workspace = useLoad(() => api('/workspace/tree'), []);
  const organizations = base.data?.organizations || [];
  const users = base.data?.users || [];

  const [orgId, setOrgId] = useState(null);
  const [reportMode, setReportMode] = useState('organizations');
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [folderFilter, setFolderFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [specificDate, setSpecificDate] = useState('');
  const [docQuery, setDocQuery] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [viewer, setViewer] = useState(null);

  const selectedId = orgId || organizations[0]?.id || null;
  const detail = useLoad(
    () => selectedId ? api(`/admin/reports?orgId=${selectedId}`) : Promise.resolve({ folders: [], documents: [] }),
    [selectedId]
  );

  if (base.error) return <div className="rpt"><ErrorBox message={base.error} onRetry={base.reload} /></div>;
  if (base.loading && !base.data) return <div className="rpt"><Spinner /></div>;

  const selected = organizations.find((org) => org.id === selectedId);
  const workspaceOrg = workspace.data?.organizations.find((org) => org.id === selectedId);
  const folders = detail.data?.folders || [];
  const documents = detail.data?.documents || [];

  const totalDocuments = organizations.reduce((sum, org) => sum + (Number(org.documents) || 0), 0);
  const activeUsers = users.filter((user) => user.active).length;
  const latestUpload = documents.map(uploadedAt).filter(Boolean)
    .sort((a, b) => new Date(b) - new Date(a))[0];
  const documentTypes = [...new Set(documents.map((doc) => doc.type).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
  const dateTarget = dateFilter === 'today' ? todayKey()
    : dateFilter === 'yesterday' ? dateKey(new Date(Date.now() - 86400000))
      : dateFilter === 'specific' ? specificDate : '';

  const visibleDocuments = documents.filter((doc) =>
    (!folderFilter || folderLabel(doc.folderCode, doc.folderName) === folderFilter) &&
    (!typeFilter || doc.type === typeFilter) &&
    (!dateTarget || dateKey(uploadedAt(doc)) === dateTarget) &&
    matches(docQuery, doc.documentId, doc.title, doc.uploadedBy));
  const visibleUsers = users.filter((user) => matches(userQuery, user.name, user.email, user.role));

  const selectOrg = (id) => {
    setOrgId(id);
    setFolderFilter('');
    setTypeFilter('');
    setDateFilter('');
    setSpecificDate('');
    setDocQuery('');
  };
  const openDocument = (index) => {
    if (workspace.error) {
      toast(workspace.error, 'error');
      return;
    }
    if (!workspaceOrg) {
      toast('Workspace folders are still loading. Try again shortly.', 'error');
      return;
    }
    setViewer({ items: visibleDocuments, index, org: workspaceOrg });
  };
  const refreshReports = () => {
    base.reload();
    detail.reload();
    workspace.reload();
  };

  return (
    <div className="rpt">
      <header className="rpt-header">
        <h2>Reports</h2>
        <p>Logins and document uploads.</p>
      </header>

      <div className="rpt-kpis">
        <Stat label="Organizations" value={organizations.length} />
        <Stat label="Documents uploaded" value={totalDocuments} />
        <Stat label="Users" value={users.length} />
        <Stat label="Active users" value={activeUsers} />
      </div>

      <div className="rpt-layout">
        <aside className="rpt-card rpt-sidebar">
          <div className="rpt-side-tabs" role="tablist" aria-label="Report type">
            <button type="button" role="tab" aria-selected={reportMode === 'organizations'} className={reportMode === 'organizations' ? 'active' : ''}
              onClick={() => setReportMode('organizations')}>
              Organizations
            </button>
            <button type="button" role="tab" aria-selected={reportMode === 'users'} className={reportMode === 'users' ? 'active' : ''}
              onClick={() => setReportMode('users')}>
              User activity
            </button>
          </div>

          {reportMode === 'organizations' ? (
            organizations.length ? (
              <ul>
                {organizations.map((org) => (
                  <li key={org.id}>
                    <button type="button" aria-current={selectedId === org.id || undefined} onClick={() => selectOrg(org.id)}>
                      <span>{org.name}</span>
                      <span className="rpt-count">{org.documents}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <div className="rpt-side-empty">No organizations</div>
          ) : (
            users.length ? (
              <ul>
                {users.map((user) => (
                  <li key={user.id}>
                    <button type="button" aria-current={selectedUserId === user.id || (!selectedUserId && user.id === users[0]?.id) || undefined}
                      onClick={() => setSelectedUserId(user.id)}>
                      <span>{user.name}</span>
                      <span className={`rpt-status ${user.active ? 'is-active' : ''}`}>{user.active ? 'Active' : 'Disabled'}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <div className="rpt-side-empty">No users</div>
          )}
        </aside>

        <div className="rpt-main" aria-busy={detail.loading || (reportMode === 'users' && base.loading)}>
          {reportMode === 'users' ? (
            <section className="rpt-card">
              <div className="rpt-card-head">
                <h3>User login activity</h3>
                <input type="search" placeholder="Search users" aria-label="Search users"
                  value={userQuery} onChange={(e) => setUserQuery(e.target.value)} />
              </div>
              <div className="rpt-table">
                <table>
                  <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Last login</th><th>Account created</th></tr></thead>
                  <tbody>
                    {visibleUsers.map((user) => (
                      <tr key={user.id} className={selectedUserId === user.id ? 'rpt-selected-row' : undefined}>
                        <td>
                          <div className="rpt-user">
                            <span className="rpt-avatar" aria-hidden="true">{initials(user.name)}</span>
                            <div><strong>{user.name}</strong><div className="rpt-muted">{user.email}</div></div>
                          </div>
                        </td>
                        <td className="rpt-role">{user.role}</td>
                        <td><span className={`rpt-status ${user.active ? 'is-active' : ''}`}>{user.active ? 'Active' : 'Disabled'}</span></td>
                        <td className="rpt-nowrap">{user.lastLoginAt ? formatDate(user.lastLoginAt) : 'Never'}</td>
                        <td className="rpt-nowrap">{formatDate(user.createdAt)}</td>
                      </tr>
                    ))}
                    {!visibleUsers.length && <tr><td colSpan="5" className="rpt-muted">No users found.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          ) : !organizations.length ? (
            <div className="rpt-card rpt-body"><Empty title="No organizations">Create an organization to start generating reports.</Empty></div>
          ) : (
            detail.error ? (
              <div className="rpt-card rpt-body"><ErrorBox message={detail.error} onRetry={detail.reload} /></div>
            ) : detail.loading && !detail.data ? (
              <div className="rpt-card rpt-body"><Spinner /></div>
            ) : (
              <>
                <section className="rpt-card">
                  <div className="rpt-card-head">
                    <h3>{selected?.name || 'Organization report'}</h3>
                    <span className="rpt-muted">
                      {(selected?.folders || 0)} folders · {(selected?.documents || 0)} documents
                      {latestUpload ? ` · Latest upload ${formatDate(latestUpload)}` : ''}
                    </span>
                  </div>
                  <div className="rpt-body">
                    <h4>Uploads by folder</h4>
                    {!folders.length ? <Empty title="No folders">No folders have been created.</Empty> : (
                      <ul className="rpt-folders">
                        {folders.map((folder) => {
                          const label = folderLabel(folder.code, folder.name);
                          const count = Number(folder.documents) || 0;
                          const progress = Math.min(count / FOLDER_DOCUMENT_CAPACITY, 1) * 100;
                          return (
                            <li key={folder.id}>
                              <button type="button" aria-pressed={folderFilter === label}
                                onClick={() => setFolderFilter(folderFilter === label ? '' : label)}>
                                <span className="rpt-folder-name">{folder.name}</span>
                                <span className="rpt-progress" role="progressbar" aria-label={`${folder.name} documents`}
                                  aria-valuemin={0} aria-valuemax={FOLDER_DOCUMENT_CAPACITY} aria-valuenow={Math.min(count, FOLDER_DOCUMENT_CAPACITY)}>
                                  <span style={{ width: `${progress}%` }} />
                                </span>
                                <span className="rpt-num"><strong>{count}</strong> <span>documents</span></span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </section>

                <section className="rpt-card">
                  <div className="rpt-card-head">
                    <h3>Uploaded documents</h3>
                    <div className="rpt-tools">
                      <input type="search" placeholder="Search documents" aria-label="Search documents"
                        value={docQuery} onChange={(e) => setDocQuery(e.target.value)} />
                    </div>
                  </div>
                  <div className="rpt-filterbar" aria-label="Document filters">
                    <label>Organization
                      <select value={selectedId || ''} onChange={(e) => selectOrg(Number(e.target.value))}>
                        {organizations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
                      </select>
                    </label>
                    <label>Folder
                      <select value={folderFilter} onChange={(e) => setFolderFilter(e.target.value)}>
                        <option value="">All folders</option>
                        {folders.map((folder) => {
                          const label = folderLabel(folder.code, folder.name);
                          return <option key={folder.id} value={label}>{label}</option>;
                        })}
                      </select>
                    </label>
                    <label>Document type
                      <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                        <option value="">All types</option>
                        {documentTypes.map((type) => <option key={type} value={type}>{type.toUpperCase()}</option>)}
                      </select>
                    </label>
                    <label>Upload date
                      <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value)}>
                        <option value="">Any date</option>
                        <option value="today">Today</option>
                        <option value="yesterday">Yesterday</option>
                        <option value="specific">Choose date</option>
                      </select>
                    </label>
                    {dateFilter === 'specific' && (
                      <label className="rpt-date-input">Date
                        <input type="date" value={specificDate} onChange={(e) => setSpecificDate(e.target.value)} />
                      </label>
                    )}
                  </div>
                  {!documents.length ? (
                    <div className="rpt-body"><Empty title="No documents">No documents have been uploaded to this organization.</Empty></div>
                  ) : !visibleDocuments.length ? (
                    <div className="rpt-body"><Empty title="No matches">Try different filters or search terms.</Empty></div>
                  ) : (
                    <div className="rpt-table">
                      <table>
                        <thead><tr><th>Document</th><th>Type</th><th>Folder</th><th>Uploaded by</th><th>Upload date</th></tr></thead>
                        <tbody>
                          {visibleDocuments.map((doc, index) => (
                            <tr key={doc.id}>
                              <td>
                                <button type="button" className="rpt-doc-open" onClick={() => openDocument(index)}
                                  aria-label={`Open ${doc.documentId || doc.title}`}>
                                  <strong>{doc.documentId || doc.title}</strong>
                                  {doc.title && doc.documentId ? <span className="rpt-muted">{doc.title}</span> : null}
                                </button>
                              </td>
                              <td>{doc.type ? doc.type.toUpperCase() : 'Unknown'}</td>
                              <td>{doc.folderName || 'Unknown folder'}</td>
                              <td>{doc.uploadedBy || 'Unknown'}</td>
                              <td className="rpt-nowrap">{formatDate(uploadedAt(doc))}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            )
          )}
        </div>
      </div>
      {viewer && (
        <Viewer items={viewer.items} index={viewer.index} org={viewer.org}
          onIndex={(index) => setViewer((current) => current ? { ...current, index } : current)}
          onClose={() => setViewer(null)}
          onChanged={(message) => { if (message) toast(message); refreshReports(); }} />
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rpt-card rpt-kpi">
      <span>{label}</span>
      <strong>{Number(value).toLocaleString()}</strong>
    </div>
  );
}