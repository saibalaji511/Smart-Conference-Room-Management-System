// ===== SPREADSHEET / ATTENDANCE LOG VIEW =====
import * as store from '../data/store.js';
import { getCurrentUser, isAdmin, isManager } from '../auth.js';
import { showToast } from '../components/toast.js';

export function renderSpreadsheet(container) {
    const user = getCurrentUser();
    const allBookings = store.getBookings().filter(b => b.status !== 'cancelled');
    const users = store.getUsers();
    const rooms = store.getRooms();
    const offices = store.getOffices();

    // Filters state
    const filters = { dateFrom: '', dateTo: '', room: '', user: '', status: '', search: '' };
    const today = new Date().toISOString().split('T')[0];

    container.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--space-xl);flex-wrap:wrap;gap:var(--space-md)">
      <div>
        <h2 style="font-size:var(--fs-2xl)">Attendance Spreadsheet</h2>
        <p style="color:var(--text-secondary)">Detailed attendance log with filtering, sorting, and export</p>
      </div>
      <div style="display:flex;gap:var(--space-sm);flex-wrap:wrap">
        <button class="btn btn-success" id="btn-export-xlsx"><i class="fas fa-file-excel"></i> Export Excel</button>
        <button class="btn btn-secondary" id="btn-export-csv"><i class="fas fa-file-csv"></i> Export CSV</button>
        <button class="btn btn-secondary" id="btn-print"><i class="fas fa-print"></i> Print</button>
      </div>
    </div>

    <!-- Summary Cards -->
    <div class="grid-stats slide-up" style="margin-bottom:var(--space-lg)">
      <div class="stat-card">
        <div class="stat-icon orange"><i class="fas fa-calendar-check"></i></div>
        <div class="stat-value" id="ss-total">${allBookings.length}</div>
        <div class="stat-label">Total Records</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green"><i class="fas fa-user-check"></i></div>
        <div class="stat-value" id="ss-checkedin">${allBookings.filter(b => b.checkedIn).length}</div>
        <div class="stat-label">Checked In</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon teal"><i class="fas fa-camera"></i></div>
        <div class="stat-value" id="ss-face">${allBookings.filter(b => b.faceVerified).length}</div>
        <div class="stat-label">Face Verified</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon red"><i class="fas fa-clock"></i></div>
        <div class="stat-value" id="ss-noshow">${allBookings.filter(b => b.status === 'auto-released').length}</div>
        <div class="stat-label">No-Shows</div>
      </div>
    </div>

    <!-- Filters Bar -->
    <div class="card slide-up" style="animation-delay:0.1s;margin-bottom:var(--space-md)">
      <div style="display:flex;gap:var(--space-sm);flex-wrap:wrap;align-items:flex-end">
        <div class="form-group" style="margin:0;flex:1;min-width:130px">
          <label style="font-size:var(--fs-xs);margin-bottom:2px">From Date</label>
          <input type="date" id="filter-from" style="font-size:var(--fs-xs);padding:6px 8px" />
        </div>
        <div class="form-group" style="margin:0;flex:1;min-width:130px">
          <label style="font-size:var(--fs-xs);margin-bottom:2px">To Date</label>
          <input type="date" id="filter-to" value="${today}" style="font-size:var(--fs-xs);padding:6px 8px" />
        </div>
        <div class="form-group" style="margin:0;flex:1;min-width:130px">
          <label style="font-size:var(--fs-xs);margin-bottom:2px">Room</label>
          <select id="filter-room" style="font-size:var(--fs-xs);padding:6px 8px">
            <option value="">All Rooms</option>
            ${rooms.map(r => `<option value="${r.id}">${r.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group" style="margin:0;flex:1;min-width:130px">
          <label style="font-size:var(--fs-xs);margin-bottom:2px">Status</label>
          <select id="filter-status" style="font-size:var(--fs-xs);padding:6px 8px">
            <option value="">All Status</option>
            <option value="confirmed">Confirmed</option>
            <option value="pending">Pending</option>
            <option value="checked-in">Checked In</option>
            <option value="completed">Completed</option>
            <option value="auto-released">No-Show</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
        <div class="form-group" style="margin:0;flex:2;min-width:180px">
          <label style="font-size:var(--fs-xs);margin-bottom:2px">Search</label>
          <input type="text" id="filter-search" placeholder="Search by name, title, room..." style="font-size:var(--fs-xs);padding:6px 8px" />
        </div>
        <button class="btn btn-primary btn-sm" id="btn-apply-filter" style="height:34px"><i class="fas fa-filter"></i> Apply</button>
        <button class="btn btn-ghost btn-sm" id="btn-clear-filter" style="height:34px"><i class="fas fa-times"></i></button>
      </div>
    </div>

    <!-- Spreadsheet Table -->
    <div class="card slide-up" style="animation-delay:0.2s;padding:0;overflow:hidden">
      <div class="table-wrap" style="max-height:70vh;overflow:auto">
        <table class="data-table" id="spreadsheet-table" style="font-size:var(--fs-xs)">
          <thead style="position:sticky;top:0;z-index:2;background:var(--bg-secondary)">
            <tr>
              <th style="width:30px;text-align:center"><input type="checkbox" id="select-all" /></th>
              <th class="sortable" data-sort="sno" style="width:40px">#</th>
              <th class="sortable" data-sort="date">Date <i class="fas fa-sort" style="opacity:0.3;font-size:0.6rem"></i></th>
              <th class="sortable" data-sort="name">Organizer <i class="fas fa-sort" style="opacity:0.3;font-size:0.6rem"></i></th>
              <th>Department</th>
              <th class="sortable" data-sort="title">Meeting <i class="fas fa-sort" style="opacity:0.3;font-size:0.6rem"></i></th>
              <th class="sortable" data-sort="room">Room <i class="fas fa-sort" style="opacity:0.3;font-size:0.6rem"></i></th>
              <th>Office</th>
              <th class="sortable" data-sort="start">Start <i class="fas fa-sort" style="opacity:0.3;font-size:0.6rem"></i></th>
              <th>End</th>
              <th>Duration</th>
              <th>Attendees</th>
              <th>Entry</th>
              <th>Exit</th>
              <th>Status</th>
              <th>Face</th>
              <th>Recurring</th>
            </tr>
          </thead>
          <tbody id="spreadsheet-body"></tbody>
        </table>
      </div>
      <div id="spreadsheet-footer" style="padding:var(--space-sm) var(--space-md);border-top:1px solid var(--border-color);display:flex;align-items:center;justify-content:space-between;font-size:var(--fs-xs);color:var(--text-muted)">
        <span id="ss-showing">Showing 0 records</span>
        <div style="display:flex;gap:var(--space-xs)">
          <button class="btn btn-ghost btn-sm" id="btn-prev-page" disabled><i class="fas fa-chevron-left"></i></button>
          <span id="ss-page-info" style="padding:4px 8px">Page 1</span>
          <button class="btn btn-ghost btn-sm" id="btn-next-page"><i class="fas fa-chevron-right"></i></button>
        </div>
      </div>
    </div>

    <style>
      .sortable { cursor:pointer; user-select:none; }
      .sortable:hover { color:var(--brand-orange); }
      #spreadsheet-table td { padding:6px 10px; white-space:nowrap; }
      #spreadsheet-table th { padding:8px 10px; white-space:nowrap; font-size:0.7rem; text-transform:uppercase; letter-spacing:0.5px; }
      #spreadsheet-table tr:hover { background:rgba(232,101,45,0.03); }
      .row-selected { background:rgba(232,101,45,0.08) !important; }
      @media print { .topbar,.sidebar,.grid-stats,.card:first-of-type,.btn { display:none !important; } #spreadsheet-table { font-size:9px; } }
    </style>
  `;

    let sortField = 'date';
    let sortDir = 'desc';
    let currentPage = 0;
    const pageSize = 50;

    function getFilteredBookings() {
        const from = container.querySelector('#filter-from')?.value || '';
        const to = container.querySelector('#filter-to')?.value || '';
        const room = container.querySelector('#filter-room')?.value || '';
        const status = container.querySelector('#filter-status')?.value || '';
        const search = (container.querySelector('#filter-search')?.value || '').toLowerCase().trim();

        let filtered = [...allBookings];
        if (from) filtered = filtered.filter(b => b.date >= from);
        if (to) filtered = filtered.filter(b => b.date <= to);
        if (room) filtered = filtered.filter(b => b.roomId === room);
        if (status) {
            if (status === 'checked-in') filtered = filtered.filter(b => b.checkedIn && !b.checkedOut);
            else if (status === 'completed') filtered = filtered.filter(b => b.checkedOut);
            else filtered = filtered.filter(b => b.status === status);
        }
        if (search) {
            filtered = filtered.filter(b => {
                const u = store.getUserById(b.userId);
                const r = store.getRoomById(b.roomId);
                return (b.title || '').toLowerCase().includes(search) ||
                    (u?.name || '').toLowerCase().includes(search) ||
                    (u?.department || '').toLowerCase().includes(search) ||
                    (r?.name || '').toLowerCase().includes(search);
            });
        }

        // Sort
        filtered.sort((a, b) => {
            let va, vb;
            switch (sortField) {
                case 'date': va = a.date; vb = b.date; break;
                case 'name': va = (store.getUserById(a.userId)?.name || ''); vb = (store.getUserById(b.userId)?.name || ''); break;
                case 'title': va = a.title; vb = b.title; break;
                case 'room': va = (store.getRoomById(a.roomId)?.name || ''); vb = (store.getRoomById(b.roomId)?.name || ''); break;
                case 'start': va = a.startTime; vb = b.startTime; break;
                default: va = a.date; vb = b.date;
            }
            const cmp = va < vb ? -1 : va > vb ? 1 : 0;
            return sortDir === 'asc' ? cmp : -cmp;
        });

        return filtered;
    }

    function renderTable() {
        const filtered = getFilteredBookings();
        const start = currentPage * pageSize;
        const paged = filtered.slice(start, start + pageSize);
        const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

        const tbody = container.querySelector('#spreadsheet-body');
        tbody.innerHTML = paged.map((b, i) => {
            const u = store.getUserById(b.userId);
            const r = store.getRoomById(b.roomId);
            const o = r ? offices.find(x => x.id === r.officeId) : null;
            const dur = calcDuration(b.startTime, b.endTime);
            const entryTime = b.checkedInAt ? new Date(b.checkedInAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';
            const exitTime = b.checkedOutAt ? new Date(b.checkedOutAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';

            let statusBadge;
            if (b.checkedOut) statusBadge = '<span class="badge badge-available" style="font-size:0.55rem">Completed</span>';
            else if (b.checkedIn) statusBadge = '<span class="badge badge-available" style="font-size:0.55rem">Checked In</span>';
            else if (b.status === 'auto-released') statusBadge = '<span class="badge badge-maintenance" style="font-size:0.55rem">No-Show</span>';
            else if (b.status === 'pending') statusBadge = '<span class="badge badge-upcoming" style="font-size:0.55rem">Pending</span>';
            else if (b.status === 'rejected') statusBadge = '<span class="badge badge-maintenance" style="font-size:0.55rem">Rejected</span>';
            else statusBadge = '<span class="badge badge-upcoming" style="font-size:0.55rem">Confirmed</span>';

            return `
          <tr data-id="${b.id}">
            <td style="text-align:center"><input type="checkbox" class="row-check" data-id="${b.id}" /></td>
            <td style="color:var(--text-muted)">${start + i + 1}</td>
            <td>${formatDate(b.date)}</td>
            <td>
              <div style="display:flex;align-items:center;gap:4px">
                <div class="avatar" style="width:20px;height:20px;font-size:0.45rem">${u?.initials || '?'}</div>
                ${u?.name || 'Unknown'}
              </div>
            </td>
            <td style="color:var(--text-muted)">${u?.department || '—'}</td>
            <td><strong>${b.title}</strong></td>
            <td>${r?.name || '—'}</td>
            <td style="font-size:0.6rem;color:var(--text-muted)">${o?.name?.split('—')[0]?.trim() || '—'}</td>
            <td>${formatTime(b.startTime)}</td>
            <td>${formatTime(b.endTime)}</td>
            <td style="color:var(--text-secondary)">${dur}</td>
            <td style="text-align:center">${b.attendees?.length || 1}</td>
            <td style="color:${b.checkedIn ? 'var(--color-success)' : 'var(--text-muted)'}">${entryTime}</td>
            <td style="color:${b.checkedOut ? 'var(--color-info)' : 'var(--text-muted)'}">${exitTime}</td>
            <td>${statusBadge}</td>
            <td style="text-align:center">${b.faceVerified ? `<i class="fas fa-check-circle" style="color:var(--color-success)" title="${b.faceConfidence}% match"></i>` : '<span style="color:var(--text-muted)">—</span>'}</td>
            <td style="text-align:center">${b.recurring ? '<i class="fas fa-redo" style="color:var(--brand-teal);font-size:0.65rem" title="Recurring"></i>' : '—'}</td>
          </tr>
        `;
        }).join('');

        if (paged.length === 0) {
            tbody.innerHTML = '<tr><td colspan="17" style="text-align:center;padding:var(--space-3xl);color:var(--text-muted)"><i class="fas fa-table" style="font-size:2rem;opacity:0.3;display:block;margin-bottom:8px"></i>No records match your filters</td></tr>';
        }

        // Update footer
        container.querySelector('#ss-showing').textContent = `Showing ${start + 1}–${Math.min(start + pageSize, filtered.length)} of ${filtered.length} records`;
        container.querySelector('#ss-page-info').textContent = `Page ${currentPage + 1} of ${totalPages}`;
        container.querySelector('#btn-prev-page').disabled = currentPage === 0;
        container.querySelector('#btn-next-page').disabled = currentPage >= totalPages - 1;

        // Update summary cards
        container.querySelector('#ss-total').textContent = filtered.length;
        container.querySelector('#ss-checkedin').textContent = filtered.filter(b => b.checkedIn).length;
        container.querySelector('#ss-face').textContent = filtered.filter(b => b.faceVerified).length;
        container.querySelector('#ss-noshow').textContent = filtered.filter(b => b.status === 'auto-released').length;
    }

    // Sorting
    container.querySelectorAll('.sortable').forEach(th => {
        th.addEventListener('click', () => {
            const field = th.dataset.sort;
            if (sortField === field) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
            else { sortField = field; sortDir = 'asc'; }
            currentPage = 0;
            renderTable();
        });
    });

    // Filtering
    container.querySelector('#btn-apply-filter')?.addEventListener('click', () => { currentPage = 0; renderTable(); });
    container.querySelector('#btn-clear-filter')?.addEventListener('click', () => {
        container.querySelector('#filter-from').value = '';
        container.querySelector('#filter-to').value = today;
        container.querySelector('#filter-room').value = '';
        container.querySelector('#filter-status').value = '';
        container.querySelector('#filter-search').value = '';
        currentPage = 0;
        renderTable();
    });
    container.querySelector('#filter-search')?.addEventListener('keydown', e => { if (e.key === 'Enter') { currentPage = 0; renderTable(); } });

    // Pagination
    container.querySelector('#btn-prev-page')?.addEventListener('click', () => { if (currentPage > 0) { currentPage--; renderTable(); } });
    container.querySelector('#btn-next-page')?.addEventListener('click', () => { currentPage++; renderTable(); });

    // Select all
    container.querySelector('#select-all')?.addEventListener('change', e => {
        container.querySelectorAll('.row-check').forEach(cb => {
            cb.checked = e.target.checked;
            cb.closest('tr').classList.toggle('row-selected', e.target.checked);
        });
    });
    container.querySelector('#spreadsheet-body')?.addEventListener('change', e => {
        if (e.target.classList.contains('row-check')) {
            e.target.closest('tr').classList.toggle('row-selected', e.target.checked);
        }
    });

    // Export CSV
    container.querySelector('#btn-export-csv')?.addEventListener('click', () => exportData('csv'));
    container.querySelector('#btn-export-xlsx')?.addEventListener('click', () => exportData('csv')); // CSV with Excel-compatible extension
    container.querySelector('#btn-print')?.addEventListener('click', () => window.print());

    function exportData(format) {
        const filtered = getFilteredBookings();
        const headers = ['S.No', 'Date', 'Organizer', 'Email', 'Department', 'Meeting Title', 'Room', 'Office', 'Start Time', 'End Time', 'Duration (min)', 'Attendees', 'Entry Time', 'Exit Time', 'Status', 'Face Verified', 'Confidence %', 'Recurring', 'Notes'];

        const rows = filtered.map((b, i) => {
            const u = store.getUserById(b.userId);
            const r = store.getRoomById(b.roomId);
            const o = r ? offices.find(x => x.id === r.officeId) : null;
            const dur = calcDurationMinutes(b.startTime, b.endTime);
            const entry = b.checkedInAt ? new Date(b.checkedInAt).toLocaleString('en-IN') : '';
            const exit = b.checkedOutAt ? new Date(b.checkedOutAt).toLocaleString('en-IN') : '';
            let status = b.checkedOut ? 'Completed' : b.checkedIn ? 'Checked In' : b.status === 'auto-released' ? 'No-Show' : b.status;

            return [
                i + 1, b.date, u?.name || '', u?.email || '', u?.department || '',
                b.title, r?.name || '', o?.name || '', b.startTime, b.endTime,
                dur, b.attendees?.length || 1, entry, exit, status,
                b.faceVerified ? 'Yes' : 'No', b.faceConfidence || '', b.recurring ? 'Yes' : 'No', b.notes || ''
            ];
        });

        const csvContent = [
            headers.join(','),
            ...rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
        ].join('\n');

        const bom = '\uFEFF';
        const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Orientbell_Attendance_${today}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        showToast(`Exported ${filtered.length} records`, 'success');
    }

    renderTable();
    updatePageTitle('Attendance Spreadsheet', 'Comprehensive attendance tracking and export');
}

function calcDuration(st, et) {
    const mins = calcDurationMinutes(st, et);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function calcDurationMinutes(st, et) {
    const [sh, sm] = st.split(':').map(Number);
    const [eh, em] = et.split(':').map(Number);
    return (eh * 60 + em) - (sh * 60 + sm);
}

function formatDate(d) {
    const date = new Date(d + 'T00:00:00');
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' });
}

function formatTime(t) { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; }
function updatePageTitle(t, s) { const a = document.getElementById('page-title'), b = document.getElementById('page-subtitle'); if (a) a.textContent = t; if (b) b.textContent = s || ''; }
