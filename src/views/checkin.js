// ===== CHECK-IN VIEW =====
import * as store from '../data/store.js';
import { getCurrentUser } from '../auth.js';
import { showToast } from '../components/toast.js';

export function renderCheckin(container) {
  const user = getCurrentUser();
  const today = new Date().toISOString().split('T')[0];
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const allTodayBookings = store.getTodaysBookings();
  const myBookings = allTodayBookings
    .filter(b => b.userId === user.id || b.attendees?.includes(user.id))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const upcoming = myBookings.filter(b => b.startTime > currentTime && !b.checkedIn && b.status === 'confirmed');
  const current = myBookings.filter(b => b.startTime <= currentTime && b.endTime > currentTime && b.status !== 'auto-released');
  const past = myBookings.filter(b => b.endTime <= currentTime || b.status === 'completed');

  const checkedInCount = myBookings.filter(b => b.checkedIn).length;
  const checkedOutCount = myBookings.filter(b => b.checkedOut).length;
  const totalCount = myBookings.length;

  container.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--space-xl);flex-wrap:wrap;gap:var(--space-md)">
      <div>
        <h2 style="font-size:var(--fs-2xl)">Check-in & Attendance</h2>
        <p style="color:var(--text-secondary)">Confirm your attendance and track entry/exit for today's meetings</p>
      </div>
      <div style="display:flex;gap:var(--space-sm)">
        <div class="stat-card" style="padding:var(--space-md)">
          <div style="font-size:var(--fs-xs);color:var(--text-muted)">Checked In</div>
          <div style="font-size:var(--fs-xl);font-weight:800;color:var(--color-success)">${checkedInCount}<span style="font-size:var(--fs-sm);color:var(--text-muted)"> / ${totalCount}</span></div>
        </div>
        <div class="stat-card" style="padding:var(--space-md)">
          <div style="font-size:var(--fs-xs);color:var(--text-muted)">Checked Out</div>
          <div style="font-size:var(--fs-xl);font-weight:800;color:var(--brand-teal)">${checkedOutCount}<span style="font-size:var(--fs-sm);color:var(--text-muted)"> / ${checkedInCount}</span></div>
        </div>
      </div>
    </div>

    ${current.length > 0 ? `
      <div style="margin-bottom:var(--space-xl)">
        <h3 style="margin-bottom:var(--space-md);display:flex;align-items:center;gap:8px">
          <span style="width:8px;height:8px;border-radius:50%;background:var(--color-success);display:inline-block;animation:pulse 2s infinite"></span>
          Happening Now
        </h3>
        ${current.map(b => renderCheckinCard(b, 'current', currentTime)).join('')}
      </div>
    ` : ''}

    ${upcoming.length > 0 ? `
      <div style="margin-bottom:var(--space-xl)">
        <h3 style="margin-bottom:var(--space-md);color:var(--text-secondary)"><i class="fas fa-clock" style="margin-right:8px;color:var(--color-warning)"></i>Upcoming</h3>
        ${upcoming.map(b => renderCheckinCard(b, 'upcoming', currentTime)).join('')}
      </div>
    ` : ''}

    ${past.length > 0 ? `
      <div style="margin-bottom:var(--space-xl)">
        <h3 style="margin-bottom:var(--space-md);color:var(--text-muted)"><i class="fas fa-history" style="margin-right:8px"></i>Earlier Today</h3>
        ${past.map(b => renderCheckinCard(b, 'past', currentTime)).join('')}
      </div>
    ` : ''}

    ${myBookings.length === 0 ? `
      <div class="card" style="text-align:center;padding:var(--space-3xl)">
        <i class="fas fa-calendar-check" style="font-size:3rem;color:var(--brand-orange);opacity:0.3;margin-bottom:var(--space-md)"></i>
        <h3>No Meetings Today</h3>
        <p style="color:var(--text-muted);margin-top:var(--space-sm)">You don't have any meetings scheduled for today.</p>
      </div>
    ` : ''}

    <div class="card slide-up" style="margin-top:var(--space-xl)">
      <div class="card-header">
        <h3 class="card-title"><i class="fas fa-clipboard-list" style="color:var(--brand-teal);margin-right:8px"></i>Attendance Log (Entry & Exit Tracking)</h3>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Meeting</th>
              <th>Room</th>
              <th>Scheduled Time</th>
              <th>Status</th>
              <th>Entry (Check-in)</th>
              <th>Exit (Check-out)</th>
              <th>Duration</th>
            </tr>
          </thead>
          <tbody>
            ${myBookings.map(b => {
    const room = store.getRoomById(b.roomId);
    const entryTime = b.checkedInAt ? new Date(b.checkedInAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';
    const exitTime = b.checkedOutAt ? new Date(b.checkedOutAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';
    let actualDuration = '—';
    if (b.checkedInAt && b.checkedOutAt) {
      const diffMs = new Date(b.checkedOutAt) - new Date(b.checkedInAt);
      const diffMin = Math.round(diffMs / 60000);
      actualDuration = `${diffMin} min`;
    }
    return `
                <tr>
                  <td><strong>${b.title}</strong></td>
                  <td>${room?.name || 'N/A'}</td>
                  <td>${formatTime(b.startTime)} — ${formatTime(b.endTime)}</td>
                  <td>${b.checkedOut ? '<span class="badge badge-available"><i class="fas fa-check-double"></i> Completed</span>' :
        b.checkedIn ? '<span class="badge badge-available"><i class="fas fa-check"></i> Present</span>' :
          b.status === 'auto-released' ? '<span class="badge badge-maintenance">Auto-Released</span>' :
            b.status === 'pending' ? '<span class="badge badge-upcoming">Pending Approval</span>' :
              b.endTime <= currentTime ? '<span class="badge badge-occupied">Missed</span>' :
                '<span class="badge badge-upcoming">Pending</span>'}</td>
                  <td style="color:${b.checkedInAt ? 'var(--color-success)' : 'var(--text-muted)'}">${entryTime}</td>
                  <td style="color:${b.checkedOutAt ? 'var(--brand-teal)' : 'var(--text-muted)'}">${exitTime}</td>
                  <td>${actualDuration}</td>
                </tr>
              `;
  }).join('')}
            ${myBookings.length === 0 ? '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:var(--space-lg)">No records</td></tr>' : ''}
          </tbody>
        </table>
      </div>
    </div>
  `;

  // Wire check-in buttons
  container.querySelectorAll('.btn-checkin').forEach(btn => {
    btn.addEventListener('click', () => {
      store.checkIn(btn.dataset.id);
      showToast('Successfully checked in! ✓', 'success');
      renderCheckin(container);
    });
  });

  // Wire check-out buttons
  container.querySelectorAll('.btn-checkout').forEach(btn => {
    btn.addEventListener('click', () => {
      store.checkOut(btn.dataset.id);
      showToast('Checked out successfully! Exit time recorded.', 'success');
      renderCheckin(container);
    });
  });

  // Wire cancel buttons
  container.querySelectorAll('.btn-cancel-booking').forEach(btn => {
    btn.addEventListener('click', () => {
      if (confirm('Cancel this booking?')) {
        store.cancelBooking(btn.dataset.id);
        showToast('Booking cancelled', 'info');
        renderCheckin(container);
      }
    });
  });

  // Wire calendar download buttons
  container.querySelectorAll('.btn-cal-download').forEach(btn => {
    btn.addEventListener('click', () => {
      const booking = store.getBookingById(btn.dataset.id);
      if (booking) {
        store.downloadICS(booking);
        showToast('Calendar file downloaded!', 'success');
      }
    });
  });

  updatePageTitle('Check-in', `${checkedInCount} of ${totalCount} checked in today`);
}

function renderCheckinCard(booking, type, currentTime) {
  const room = store.getRoomById(booking.roomId);
  const organizer = store.getUserById(booking.userId);
  const canCheckIn = type === 'current' && !booking.checkedIn && booking.status === 'confirmed';
  const canCheckOut = booking.checkedIn && !booking.checkedOut;
  const isUpcomingSoon = type === 'upcoming' && (timeToMin(booking.startTime) - timeToMin(currentTime)) <= 15;

  return `
    <div class="checkin-card ${type === 'current' ? 'slide-up' : ''}" style="${type === 'current' && !booking.checkedIn ? 'border-left:3px solid var(--color-success)' : ''}${booking.checkedIn && !booking.checkedOut ? 'border-left:3px solid var(--brand-teal)' : ''}${booking.checkedOut ? 'border-left:3px solid var(--text-muted)' : ''}">
      <div class="avatar avatar-lg" style="font-size:1rem">
        <i class="fas ${room?.icon || 'fa-door-open'}"></i>
      </div>
      <div class="checkin-info">
        <div class="checkin-room">${booking.title}</div>
        <div class="checkin-time">
          <i class="fas fa-door-open" style="margin-right:4px"></i>${room?.name || 'Unknown'} · 
          <i class="fas fa-clock" style="margin:0 4px"></i>${formatTime(booking.startTime)} — ${formatTime(booking.endTime)} · 
          <i class="fas fa-users" style="margin:0 4px"></i>${booking.attendees?.length || 1} attendees
        </div>
        ${booking.notes ? `<div style="font-size:var(--fs-xs);color:var(--text-muted);margin-top:4px">${booking.notes}</div>` : ''}
        ${booking.checkedInAt ? `<div style="font-size:var(--fs-xs);color:var(--color-success);margin-top:4px"><i class="fas fa-sign-in-alt" style="margin-right:4px"></i>Entry: ${new Date(booking.checkedInAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</div>` : ''}
        ${booking.checkedOutAt ? `<div style="font-size:var(--fs-xs);color:var(--brand-teal);margin-top:2px"><i class="fas fa-sign-out-alt" style="margin-right:4px"></i>Exit: ${new Date(booking.checkedOutAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</div>` : ''}
      </div>
      <div class="checkin-actions">
        ${booking.checkedOut ? '<span class="badge badge-available"><i class="fas fa-check-double"></i> Completed</span>' : ''}
        ${canCheckOut ? `<button class="btn btn-secondary btn-sm btn-checkout" data-id="${booking.id}"><i class="fas fa-sign-out-alt"></i> Check Out</button>` : ''}
        ${booking.checkedIn && !booking.checkedOut ? '<span class="badge badge-available"><i class="fas fa-check-circle"></i> Checked In</span>' : ''}
        ${canCheckIn ? `<button class="btn btn-success btn-checkin" data-id="${booking.id}"><i class="fas fa-check"></i> Check In</button>` : ''}
        ${isUpcomingSoon && !booking.checkedIn ? `<button class="btn btn-success btn-sm btn-checkin" data-id="${booking.id}"><i class="fas fa-check"></i> Early Check-in</button>` : ''}
        ${!booking.checkedIn && booking.status === 'confirmed' ? `<button class="btn btn-ghost btn-sm btn-cancel-booking" data-id="${booking.id}"><i class="fas fa-times"></i></button>` : ''}
        ${booking.status === 'auto-released' ? '<span class="badge badge-maintenance">Released</span>' : ''}
        ${booking.status === 'pending' ? '<span class="badge badge-upcoming">Awaiting Approval</span>' : ''}
        <button class="btn btn-ghost btn-sm btn-cal-download" data-id="${booking.id}" title="Download calendar file"><i class="fas fa-calendar-alt"></i></button>
      </div>
    </div>
  `;
}

function timeToMin(t) { const [h, m] = t.split(':').map(Number); return h * 60 + m; }
function formatTime(t) { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; }
function updatePageTitle(t, s) { const a = document.getElementById('page-title'), b = document.getElementById('page-subtitle'); if (a) a.textContent = t; if (b) b.textContent = s || ''; }
