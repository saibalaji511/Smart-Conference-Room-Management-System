// ===== VISITOR MANAGEMENT VIEW =====
import * as store from '../data/store.js';
import { getCurrentUser, isAdmin, isManager } from '../auth.js';
import { showToast } from '../components/toast.js';
import { openModal, closeModal } from '../components/modal.js';

export function renderVisitors(container) {
    const user = getCurrentUser();
    const today = new Date().toISOString().split('T')[0];
    const allVisitors = store.getVisitors();
    const todaysVisitors = store.getTodaysVisitors();
    const offices = store.getOffices();
    const rooms = store.getRooms();

    const checkedIn = todaysVisitors.filter(v => v.status === 'checked-in').length;
    const checkedOut = todaysVisitors.filter(v => v.status === 'checked-out').length;
    const expected = todaysVisitors.filter(v => v.status === 'expected').length;

    container.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--space-xl);flex-wrap:wrap;gap:var(--space-md)">
      <div>
        <h2 style="font-size:var(--fs-2xl)">Visitor Management</h2>
        <p style="color:var(--text-secondary)">Register, track, and manage visitors across all offices</p>
      </div>
      <div style="display:flex;gap:var(--space-sm)">
        <button class="btn btn-primary" id="btn-add-visitor"><i class="fas fa-user-plus"></i> Register Visitor</button>
        <button class="btn btn-secondary" id="btn-export-visitors"><i class="fas fa-download"></i> Export</button>
      </div>
    </div>

    <!-- Stats -->
    <div class="grid-stats slide-up">
      <div class="stat-card">
        <div class="stat-icon orange"><i class="fas fa-user-clock"></i></div>
        <div class="stat-value">${expected}</div>
        <div class="stat-label">Expected Today</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green"><i class="fas fa-user-check"></i></div>
        <div class="stat-value">${checkedIn}</div>
        <div class="stat-label">Currently In</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon teal"><i class="fas fa-user-minus"></i></div>
        <div class="stat-value">${checkedOut}</div>
        <div class="stat-label">Checked Out</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon blue"><i class="fas fa-users"></i></div>
        <div class="stat-value">${allVisitors.length}</div>
        <div class="stat-label">Total Visitors</div>
      </div>
    </div>

    <!-- Today's Visitors -->
    <div class="card slide-up" style="margin-top:var(--space-xl)">
      <div class="card-header">
        <h3 class="card-title"><i class="fas fa-calendar-day" style="color:var(--brand-orange);margin-right:8px"></i>Today's Visitors</h3>
      </div>
      ${todaysVisitors.length === 0 ? `
        <div style="text-align:center;padding:var(--space-3xl);color:var(--text-muted)">
          <i class="fas fa-user-slash" style="font-size:2.5rem;opacity:0.3;margin-bottom:var(--space-md);display:block"></i>
          <p>No visitors registered for today. Click "Register Visitor" to add one.</p>
        </div>
      ` : `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Visitor</th>
              <th>Company</th>
              <th>Host</th>
              <th>Purpose</th>
              <th>Meeting Room</th>
              <th>Status</th>
              <th>Entry Time</th>
              <th>Exit Time</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${todaysVisitors.map(v => {
        const room = rooms.find(r => r.id === v.roomId);
        return `
              <tr>
                <td>
                  <div style="display:flex;align-items:center;gap:8px">
                    <div class="avatar" style="width:32px;height:32px;font-size:0.6rem;background:var(--gradient-brand)">${(v.name || 'V').substring(0, 2).toUpperCase()}</div>
                    <div>
                      <strong>${v.name}</strong>
                      <div style="font-size:var(--fs-xs);color:var(--text-muted)">${v.email || v.phone || ''}</div>
                    </div>
                  </div>
                </td>
                <td>${v.company || '—'}</td>
                <td>${v.hostName || '—'}</td>
                <td>${v.purpose || '—'}</td>
                <td>${room?.name || '—'}</td>
                <td>
                  ${v.status === 'expected' ? '<span class="badge badge-upcoming"><i class="fas fa-clock"></i> Expected</span>' :
                v.status === 'checked-in' ? '<span class="badge badge-available"><i class="fas fa-check"></i> In Building</span>' :
                    '<span class="badge badge-maintenance"><i class="fas fa-sign-out-alt"></i> Left</span>'}
                </td>
                <td style="color:${v.checkInTime ? 'var(--color-success)' : 'var(--text-muted)'}">${v.checkInTime ? new Date(v.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                <td style="color:${v.checkOutTime ? 'var(--brand-teal)' : 'var(--text-muted)'}">${v.checkOutTime ? new Date(v.checkOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                <td>
                  <div style="display:flex;gap:4px">
                    ${v.status === 'expected' ? `<button class="btn btn-success btn-sm btn-visitor-checkin" data-id="${v.id}" title="Check In"><i class="fas fa-sign-in-alt"></i></button>` : ''}
                    ${v.status === 'checked-in' ? `<button class="btn btn-secondary btn-sm btn-visitor-checkout" data-id="${v.id}" title="Check Out"><i class="fas fa-sign-out-alt"></i></button>` : ''}
                    <button class="btn btn-ghost btn-sm btn-visitor-delete" data-id="${v.id}" title="Delete"><i class="fas fa-trash"></i></button>
                  </div>
                </td>
              </tr>
            `;
    }).join('')}
          </tbody>
        </table>
      </div>
      `}
    </div>

    <!-- All Visitors Log -->
    ${allVisitors.length > todaysVisitors.length ? `
    <div class="card slide-up" style="margin-top:var(--space-lg)">
      <div class="card-header">
        <h3 class="card-title"><i class="fas fa-history" style="color:var(--brand-teal);margin-right:8px"></i>Visitor History</h3>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Visitor</th>
              <th>Company</th>
              <th>Host</th>
              <th>Purpose</th>
              <th>Entry</th>
              <th>Exit</th>
              <th>Duration</th>
            </tr>
          </thead>
          <tbody>
            ${allVisitors.filter(v => v.date !== today).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 50).map(v => {
        let duration = '—';
        if (v.checkInTime && v.checkOutTime) {
            const diffMs = new Date(v.checkOutTime) - new Date(v.checkInTime);
            const diffMin = Math.round(diffMs / 60000);
            duration = diffMin >= 60 ? `${Math.floor(diffMin / 60)}h ${diffMin % 60}m` : `${diffMin}m`;
        }
        return `
                <tr>
                  <td>${v.date}</td>
                  <td><strong>${v.name}</strong></td>
                  <td>${v.company || '—'}</td>
                  <td>${v.hostName || '—'}</td>
                  <td>${v.purpose || '—'}</td>
                  <td>${v.checkInTime ? new Date(v.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                  <td>${v.checkOutTime ? new Date(v.checkOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                  <td>${duration}</td>
                </tr>
              `;
    }).join('')}
          </tbody>
        </table>
      </div>
    </div>
    ` : ''}
  `;

    // Wire buttons
    container.querySelector('#btn-add-visitor')?.addEventListener('click', () => showVisitorModal(rooms, offices, user, container));

    container.querySelectorAll('.btn-visitor-checkin').forEach(btn => {
        btn.addEventListener('click', () => {
            store.visitorCheckIn(btn.dataset.id);
            showToast('Visitor checked in! Entry time recorded.', 'success');
            renderVisitors(container);
        });
    });

    container.querySelectorAll('.btn-visitor-checkout').forEach(btn => {
        btn.addEventListener('click', () => {
            store.visitorCheckOut(btn.dataset.id);
            showToast('Visitor checked out! Exit time recorded.', 'success');
            renderVisitors(container);
        });
    });

    container.querySelectorAll('.btn-visitor-delete').forEach(btn => {
        btn.addEventListener('click', () => {
            if (confirm('Delete this visitor record?')) {
                store.deleteVisitor(btn.dataset.id);
                showToast('Visitor record deleted', 'info');
                renderVisitors(container);
            }
        });
    });

    container.querySelector('#btn-export-visitors')?.addEventListener('click', () => {
        const visitors = store.getVisitors();
        const rows = ['Name,Company,Host,Purpose,Date,Entry Time,Exit Time,Status'];
        visitors.forEach(v => {
            rows.push(`"${v.name}","${v.company || ''}","${v.hostName || ''}","${v.purpose || ''}",${v.date},${v.checkInTime || ''},${v.checkOutTime || ''},${v.status}`);
        });
        const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'visitor-log.csv'; a.click();
        URL.revokeObjectURL(url);
        showToast('Visitor log exported!', 'success');
    });

    updatePageTitle('Visitor Management', `${todaysVisitors.length} visitor${todaysVisitors.length !== 1 ? 's' : ''} today`);
}

function showVisitorModal(rooms, offices, user, container) {
    const today = new Date().toISOString().split('T')[0];

    openModal(`
    <div class="modal-header">
      <h3><i class="fas fa-user-plus" style="color:var(--brand-orange);margin-right:8px"></i>Register Visitor</h3>
      <button class="modal-close"><i class="fas fa-times"></i></button>
    </div>
    <form id="visitor-form">
      <div class="form-row">
        <div class="form-group">
          <label for="visitor-name">Visitor Name *</label>
          <input type="text" id="visitor-name" placeholder="e.g., Amit Sharma" required />
        </div>
        <div class="form-group">
          <label for="visitor-company">Company</label>
          <input type="text" id="visitor-company" placeholder="e.g., ABC Corp" />
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label for="visitor-email">Email</label>
          <input type="email" id="visitor-email" placeholder="visitor@example.com" />
        </div>
        <div class="form-group">
          <label for="visitor-phone">Phone</label>
          <input type="tel" id="visitor-phone" placeholder="9876543210" />
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label for="visitor-host">Host (Employee Name) *</label>
          <input type="text" id="visitor-host" placeholder="Who are they meeting?" required />
        </div>
        <div class="form-group">
          <label for="visitor-date">Visit Date</label>
          <input type="date" id="visitor-date" value="${today}" min="${today}" />
        </div>
      </div>
      <div class="form-group">
        <label for="visitor-purpose">Purpose of Visit *</label>
        <select id="visitor-purpose" required>
          <option value="">Select purpose</option>
          <option value="Business Meeting">Business Meeting</option>
          <option value="Client Presentation">Client Presentation</option>
          <option value="Interview">Interview</option>
          <option value="Delivery">Delivery</option>
          <option value="Maintenance">Maintenance</option>
          <option value="Site Visit">Site Visit</option>
          <option value="Training">Training</option>
          <option value="Other">Other</option>
        </select>
      </div>
      <div class="form-group">
        <label for="visitor-room">Meeting Room (optional)</label>
        <select id="visitor-room">
          <option value="">No specific room</option>
          ${rooms.filter(r => r.status !== 'maintenance').map(r => `<option value="${r.id}">${r.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label for="visitor-notes">Notes</label>
        <textarea id="visitor-notes" rows="2" placeholder="Additional details..."></textarea>
      </div>
      <div style="display:flex;gap:var(--space-sm);justify-content:flex-end;margin-top:var(--space-lg)">
        <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
        <button type="submit" class="btn btn-primary"><i class="fas fa-check"></i> Register Visitor</button>
      </div>
    </form>
  `);

    document.getElementById('visitor-form')?.addEventListener('submit', e => {
        e.preventDefault();
        const name = document.getElementById('visitor-name').value.trim();
        const purpose = document.getElementById('visitor-purpose').value;
        const host = document.getElementById('visitor-host').value.trim();

        if (!name) { showToast('Enter visitor name', 'warning'); return; }
        if (!purpose) { showToast('Select purpose of visit', 'warning'); return; }
        if (!host) { showToast('Enter host name', 'warning'); return; }

        store.addVisitor({
            name,
            company: document.getElementById('visitor-company').value.trim(),
            email: document.getElementById('visitor-email').value.trim(),
            phone: document.getElementById('visitor-phone').value.trim(),
            hostName: host,
            hostId: user.id,
            purpose,
            roomId: document.getElementById('visitor-room').value || null,
            date: document.getElementById('visitor-date').value,
            notes: document.getElementById('visitor-notes').value.trim(),
        });

        closeModal();
        showToast(`Visitor "${name}" registered!`, 'success');
        renderVisitors(container);
    });
}

function updatePageTitle(t, s) { const a = document.getElementById('page-title'), b = document.getElementById('page-subtitle'); if (a) a.textContent = t; if (b) b.textContent = s || ''; }
