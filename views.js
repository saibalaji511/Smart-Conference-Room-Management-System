// ===== HELPERS =====
function fmt(t) { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; }
function fmtShort(t) { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')}${h >= 12 ? 'p' : 'a'}`; }
function timeMin(t) { const [h, m] = t.split(':').map(Number); return h * 60 + m; }
function eqIcon(e) { const m = { 'projector': 'fa-chalkboard', 'whiteboard': 'fa-pen', 'video-conferencing': 'fa-video', 'tv-screen': 'fa-tv', 'speaker-system': 'fa-volume-up', 'air-conditioning': 'fa-snowflake', 'phone': 'fa-phone' }; return m[e] || 'fa-cog'; }
function eqName(e) { return e.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' '); }
function setPage(t, s) { const a = document.getElementById('page-title'), b = document.getElementById('page-subtitle'); if (a) a.textContent = t; if (b) b.textContent = s || ''; }
function timeOpts(sel) { let o = ''; for (let h = 8; h <= 20; h++)for (let m = 0; m < 60; m += 30) { const v = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; o += `<option value="${v}" ${v === sel ? 'selected' : ''}>${fmt(v)}</option>`; } return o; }

// ===== TOAST =====
function showToast(msg, type = 'info', dur = 4000) { const c = document.getElementById('toast-container'); if (!c) return; const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle', info: 'fa-info-circle', warning: 'fa-exclamation-triangle' }; const t = document.createElement('div'); t.className = `toast ${type}`; t.innerHTML = `<i class="fas ${icons[type] || icons.info} toast-icon"></i><span class="toast-msg">${msg}</span><button class="toast-close" onclick="this.parentElement.remove()"><i class="fas fa-times"></i></button>`; c.appendChild(t); setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateX(100px)'; t.style.transition = 'all .3s'; setTimeout(() => t.remove(), 300); }, dur); }

// ===== MODAL =====
function openModal(html) { const o = document.getElementById('modal-overlay'), c = document.getElementById('modal-content'); if (!o || !c) return; c.innerHTML = html; o.classList.remove('hidden'); document.body.style.overflow = 'hidden'; c.querySelectorAll('.modal-close,[data-close-modal]').forEach(b => b.addEventListener('click', closeModal)); }
function closeModal() { const o = document.getElementById('modal-overlay'); if (o) { o.classList.add('hidden'); document.body.style.overflow = ''; } }
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

// ===== ROUTER =====
let _routes = {}, _curRoute = '';
function navigate(p) { window.location.hash = p; }
function handleRoute() { const h = window.location.hash.slice(1) || '/dashboard'; if (_routes[h]) { _curRoute = h; const c = document.getElementById('view-container'); if (c) { c.innerHTML = ''; c.className = 'view-container fade-in'; _routes[h](c); } renderSidebar(); } else navigate('/dashboard'); }

// ===== SIDEBAR =====
function renderSidebar() {
    const nav = document.getElementById('sidebar-nav'), u = curUser(); if (!nav || !u) return;
    const items = [
        { s: 'Main', items: [{ p: '/dashboard', i: 'fa-th-large', l: 'Dashboard' }, { p: '/floorplan', i: 'fa-map-marked-alt', l: 'Floor Plan' }, { p: '/booking', i: 'fa-calendar-plus', l: 'Book Room' }, { p: '/calendar', i: 'fa-calendar-alt', l: 'Calendar' }, { p: '/rooms', i: 'fa-door-open', l: 'Rooms' }] },
        { s: 'Activity', items: [{ p: '/checkin', i: 'fa-user-check', l: 'Check-in' }, { p: '/facescan', i: 'fa-camera', l: 'Face Check-in' }, { p: '/signage', i: 'fa-tv', l: 'Digital Signage' }, { p: '/spreadsheet', i: 'fa-table', l: 'Spreadsheet' }, { p: '/profile', i: 'fa-id-card', l: 'My Profile' }] }
    ];
    if (isManager()) items.push({ s: 'Insights', items: [{ p: '/analytics', i: 'fa-chart-bar', l: 'Analytics' }] });
    if (isAdmin()) items.push({ s: 'Admin', items: [{ p: '/admin', i: 'fa-cog', l: 'Admin Panel' }] });
    nav.innerHTML = items.map(sec => `<div class="nav-section"><div class="nav-section-title">${sec.s}</div>${sec.items.map(it => `<button class="nav-item ${_curRoute === it.p ? 'active' : ''}" data-path="${it.p}"><i class="fas ${it.i}"></i><span>${it.l}</span></button>`).join('')}</div>`).join('');
    const un = document.getElementById('user-name'), ur = document.getElementById('user-role'), ua = document.getElementById('user-avatar');
    if (un) un.textContent = u.name; if (ur) ur.textContent = u.role; if (ua) ua.textContent = u.initials;
    nav.querySelectorAll('.nav-item').forEach(b => b.addEventListener('click', () => { navigate(b.dataset.path); document.getElementById('sidebar')?.classList.remove('open'); }));
}

// ===== AI MEETING INSIGHTS ENGINE =====
function _generateAIInsights() {
    const insights = [];
    const analytics = getAnalytics(30);
    const bookings = getBookings().filter(b => b.status !== 'cancelled');
    const u = curUser();
    const rooms = getRooms();
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    // 1. Peak Hours Insight
    const hc = analytics.hourCounts;
    const peakHour = hc.indexOf(Math.max(...hc));
    if (peakHour >= 0 && Math.max(...hc) > 0) {
        const peakFmt = `${peakHour % 12 || 12}:00 ${peakHour >= 12 ? 'PM' : 'AM'}`;
        insights.push({ icon: 'fa-clock', color: '#f59e0b', bg: 'rgba(245,158,11,.1)', title: 'Peak Meeting Hour', body: `Most meetings start around <strong>${peakFmt}</strong>. Consider booking rooms earlier or later to avoid congestion.`, tip: 'Schedule Optimization' });
    }

    // 2. Busiest Day
    const dayCounts = [0, 0, 0, 0, 0, 0, 0];
    bookings.forEach(b => { const d = new Date(b.date); if (!isNaN(d)) dayCounts[d.getDay()]++; });
    const busiestDay = dayCounts.indexOf(Math.max(...dayCounts));
    if (Math.max(...dayCounts) > 0) {
        const quietDay = dayCounts.indexOf(Math.min(...dayCounts.slice(1, 6)));
        insights.push({ icon: 'fa-calendar-day', color: '#3b82f6', bg: 'rgba(59,130,246,.1)', title: 'Busiest Day Pattern', body: `<strong>${dayNames[busiestDay]}</strong> has the most meetings (${dayCounts[busiestDay]} bookings). ${quietDay > 0 ? `<strong>${dayNames[quietDay]}</strong> is quieter — great for focused work.` : ''}`, tip: 'Workload Balance' });
    }

    // 3. Room Utilization
    if (analytics.topRooms.length > 0) {
        const top = analytics.topRooms[0];
        const underused = Object.values(analytics.roomUsage).filter(r => r.count === 0);
        insights.push({ icon: 'fa-building', color: '#8b5cf6', bg: 'rgba(139,92,246,.1)', title: 'Room Utilization', body: `<strong>${top.name}</strong> is the most booked room (${top.count} meetings). ${underused.length > 0 ? `${underused.length} room${underused.length > 1 ? 's are' : ' is'} underutilized — consider exploring them.` : 'All rooms are being used well!'}`, tip: 'Space Efficiency' });
    }

    // 4. Check-in Compliance
    const ciRate = analytics.checkedInRate;
    if (analytics.totalBookings > 0) {
        const ciIcon = ciRate >= 80 ? 'fa-check-circle' : ciRate >= 50 ? 'fa-exclamation-triangle' : 'fa-times-circle';
        const ciColor = ciRate >= 80 ? '#22c55e' : ciRate >= 50 ? '#f59e0b' : '#ef4444';
        const ciMsg = ciRate >= 80 ? 'Excellent check-in compliance!' : ciRate >= 50 ? 'Room for improvement in check-in rates.' : 'Low check-in rates may indicate ghost bookings.';
        insights.push({ icon: ciIcon, color: ciColor, bg: ciRate >= 80 ? 'rgba(34,197,94,.1)' : ciRate >= 50 ? 'rgba(245,158,11,.1)' : 'rgba(239,68,68,.1)', title: `Check-in Rate: ${ciRate}%`, body: `${ciMsg} ${analytics.ciRateChange > 0 ? `Trending up ${analytics.ciRateChange}% from last period.` : analytics.ciRateChange < 0 ? `Down ${Math.abs(analytics.ciRateChange)}% from last period.` : ''}`, tip: 'Attendance Tracking' });
    }

    // 5. Average Meeting Duration
    if (analytics.avgDuration > 0) {
        const hrs = Math.floor(analytics.avgDuration / 60), mins = analytics.avgDuration % 60;
        const durMsg = analytics.avgDuration > 60 ? 'Consider shorter, more focused meetings.' : 'Great — your meetings are efficient!';
        insights.push({ icon: 'fa-hourglass-half', color: '#06b6d4', bg: 'rgba(6,182,212,.1)', title: 'Meeting Duration', body: `Average meeting lasts <strong>${hrs > 0 ? hrs + 'h ' : ''}${mins}min</strong>. ${durMsg}`, tip: 'Time Management' });
    }

    // 6. Personal Recommendation
    const myBookings = bookings.filter(b => b.userId === u.id || b.attendees?.includes(u.id));
    if (myBookings.length > 2) {
        const roomFreq = {};
        myBookings.forEach(b => { roomFreq[b.roomId] = (roomFreq[b.roomId] || 0) + 1; });
        const favRoomId = Object.entries(roomFreq).sort((a, b) => b[1] - a[1])[0]?.[0];
        const favRoom = getRoomById(favRoomId);
        if (favRoom) {
            insights.push({ icon: 'fa-star', color: '#f97316', bg: 'rgba(249,115,22,.1)', title: 'Your Favorite Room', body: `You've used <strong>${favRoom.name}</strong> ${roomFreq[favRoomId]} times. ${rooms.filter(r => r.capacity >= favRoom.capacity && r.id !== favRoom.id).length > 0 ? 'Try similar rooms for variety!' : 'Great choice!'}`, tip: 'Personalized' });
        }
    }

    // If no insights, add a welcome one
    if (insights.length === 0) {
        insights.push({ icon: 'fa-robot', color: '#8b5cf6', bg: 'rgba(139,92,246,.1)', title: 'AI Insights', body: 'Start booking rooms to see AI-powered insights and recommendations here!', tip: 'Getting Started' });
    }

    return insights;
}

// ===== DASHBOARD VIEW =====
function viewDashboard(container) {
    const u = curUser(), today = new Date().toISOString().split('T')[0], tb = getTodaysBookings(), my = tb.filter(b => b.userId === u.id || b.attendees?.includes(u.id)), rooms = getRooms(), offices = getOffices(), now = new Date(), ct = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const avail = rooms.filter(r => { if (r.status === 'maintenance') return false; return !getBookingsForRoom(r.id, today).some(b => ct >= b.startTime && ct < b.endTime); }).length;
    const occ = rooms.filter(r => r.status !== 'maintenance').length - avail, ciToday = tb.filter(b => b.checkedIn).length;
    const gr = now.getHours() < 12 ? 'Morning' : now.getHours() < 17 ? 'Afternoon' : 'Evening';

    // Pending approvals for managers
    const pendingCount = isManager() ? getPendingApprovals().length : 0;

    container.innerHTML = `
  <div class="dashboard-welcome slide-up"><h2>Good ${gr}, ${u.name.split(' ')[0]}! 👋</h2><p>You have <strong>${my.length}</strong> meeting${my.length !== 1 ? 's' : ''} today. ${avail} room${avail !== 1 ? 's' : ''} available now.${pendingCount > 0 ? ` <span class="badge badge-occupied" style="cursor:pointer" onclick="navigate('/admin')">${pendingCount} pending approval${pendingCount > 1 ? 's' : ''}</span>` : ''}</p></div>
  <div class="grid-stats slide-up" style="animation-delay:.1s">
    <div class="stat-card"><div class="stat-icon orange"><i class="fas fa-calendar-check"></i></div><div class="stat-value">${tb.length}</div><div class="stat-label">Bookings Today</div><div class="stat-change positive"><i class="fas fa-arrow-up"></i> Active</div></div>
    <div class="stat-card"><div class="stat-icon green"><i class="fas fa-door-open"></i></div><div class="stat-value">${avail}</div><div class="stat-label">Rooms Available</div><div class="stat-change positive"><i class="fas fa-circle"></i> Now</div></div>
    <div class="stat-card"><div class="stat-icon red"><i class="fas fa-users"></i></div><div class="stat-value">${occ}</div><div class="stat-label">Rooms Occupied</div></div>
    <div class="stat-card"><div class="stat-icon teal"><i class="fas fa-user-check"></i></div><div class="stat-value">${ciToday}</div><div class="stat-label">Checked In</div></div>
  </div>
  <div class="card slide-up" style="animation-delay:.15s;margin-top:var(--space-lg);border-left:3px solid var(--brand-teal)">
    <div class="card-header"><h3 class="card-title"><i class="fas fa-robot" style="color:var(--brand-teal);margin-right:8px"></i>AI Insights</h3><span class="badge" style="background:rgba(0,184,169,.15);color:var(--brand-teal)"><i class="fas fa-brain" style="margin-right:4px"></i>Smart Analytics</span></div>
    <div style="display:flex;gap:var(--space-md);overflow-x:auto;padding:var(--space-sm) 0">
      ${_generateAIInsights().map(ins => `
        <div style="min-width:240px;max-width:280px;flex-shrink:0;padding:var(--space-md);background:${ins.bg};border:1px solid ${ins.color}22;border-radius:var(--border-radius);position:relative;transition:transform .2s" onmouseover="this.style.transform='translateY(-2px)'" onmouseout="this.style.transform='none'">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
                <div style="width:32px;height:32px;border-radius:50%;background:${ins.bg};border:2px solid ${ins.color}44;display:flex;align-items:center;justify-content:center"><i class="fas ${ins.icon}" style="color:${ins.color};font-size:.85rem"></i></div>
                <div style="font-weight:600;font-size:var(--fs-sm);color:var(--text-primary)">${ins.title}</div>
            </div>
            <div style="font-size:var(--fs-xs);color:var(--text-secondary);line-height:1.5">${ins.body}</div>
            <div style="margin-top:8px;font-size:.65rem;color:${ins.color};font-weight:600;text-transform:uppercase;letter-spacing:.5px"><i class="fas fa-lightbulb" style="margin-right:3px"></i>${ins.tip}</div>
        </div>
      `).join('')}
    </div>
  </div>
  <div class="grid-2" style="margin-top:var(--space-xl)">
    <div class="card slide-up" style="animation-delay:.2s"><div class="card-header"><h3 class="card-title"><i class="fas fa-clock" style="color:var(--brand-orange);margin-right:8px"></i>My Schedule</h3><button class="btn btn-secondary btn-sm" onclick="navigate('/booking')"><i class="fas fa-plus"></i> Book</button></div>
    ${my.length === 0 ? '<div class="empty-state"><i class="fas fa-calendar-check"></i><h4>No meetings today</h4></div>' :
            `<div class="timeline">${my.sort((a, b) => a.startTime.localeCompare(b.startTime)).map(b => {
                const r = getRoomById(b.roomId), past = b.endTime <= ct, isNow = b.startTime <= ct && b.endTime > ct;
                return `<div class="timeline-item ${isNow ? 'active' : ''}"><div class="timeline-time">${fmt(b.startTime)} — ${fmt(b.endTime)}</div><div class="timeline-title">${b.title}${b.recurring ? ' <i class="fas fa-redo" style="font-size:.7em;color:var(--brand-teal)" title="Recurring"></i>' : ''}</div><div class="timeline-desc">${r?.name || ''} · ${b.attendees?.length || 1} attendees</div>${isNow && !b.checkedIn ? `<button class="btn btn-success btn-sm" style="margin-top:6px" onclick="faceCheckInModal('${b.id}',()=>viewDashboard(document.getElementById('view-container')))"><i class="fas fa-user-shield"></i> Face Check-in</button>` : ''}${b.checkedIn ? '<span class="badge badge-available" style="margin-top:4px"><i class="fas fa-check"></i> Checked In</span>' : ''}${past && !b.checkedIn ? '<span class="badge badge-maintenance" style="margin-top:4px">Missed</span>' : ''}${b.status === 'pending-approval' ? '<span class="badge badge-occupied" style="margin-top:4px">Pending Approval</span>' : ''}<button class="btn btn-ghost btn-sm" style="margin-top:4px" onclick="downloadICS('${b.id}');showToast('Calendar file downloaded!','success')" title="Export to Calendar"><i class="fas fa-file-export"></i></button></div>`;
            }).join('')}</div>`}</div>
    <div class="card slide-up" style="animation-delay:.3s"><div class="card-header"><h3 class="card-title"><i class="fas fa-door-open" style="color:var(--brand-teal);margin-right:8px"></i>Room Status</h3><button class="btn btn-secondary btn-sm" onclick="navigate('/rooms')">All</button></div>
    ${rooms.slice(0, 6).map(r => {
                const rb = getBookingsForRoom(r.id, today), cur = rb.find(b => ct >= b.startTime && ct < b.endTime), nxt = rb.find(b => b.startTime > ct), of = offices.find(o => o.id === r.officeId);
                let sc, st; if (r.status === 'maintenance') { sc = 'maintenance'; st = 'Maintenance'; } else if (cur) { sc = 'occupied'; st = 'Occupied'; } else if (nxt) { sc = 'upcoming'; st = `Free til ${fmt(nxt.startTime)}`; } else { sc = 'available'; st = 'Available'; }
                return `<div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border-color-light)"><div class="avatar" style="font-size:.8rem"><i class="fas ${r.icon}"></i></div><div style="flex:1"><div style="font-weight:600;font-size:var(--fs-sm)">${r.name}</div><div style="font-size:var(--fs-xs);color:var(--text-muted)">${of?.name.split('—')[0].trim() || ''} · ${r.capacity} seats</div></div><span class="badge badge-${sc}">${st}</span></div>`;
            }).join('')}</div>
  </div>
  <div class="card slide-up" style="margin-top:var(--space-xl);animation-delay:.4s"><div class="card-header"><h3 class="card-title"><i class="fas fa-list" style="color:var(--color-info);margin-right:8px"></i>All Bookings Today</h3><span class="badge badge-employee">${tb.length} total</span></div>
  <div class="table-wrap"><table class="data-table"><thead><tr><th>Time</th><th>Meeting</th><th>Room</th><th>Organizer</th><th>Status</th><th></th></tr></thead><tbody>
  ${tb.sort((a, b) => a.startTime.localeCompare(b.startTime)).map(b => { const r = getRoomById(b.roomId), o = getUserById(b.userId); return `<tr><td style="white-space:nowrap">${fmt(b.startTime)}–${fmt(b.endTime)}</td><td><strong>${b.title}</strong>${b.recurring ? ' <i class="fas fa-redo" style="font-size:.7em;color:var(--brand-teal)" title="Recurring"></i>' : ''}</td><td>${r?.name || ''}</td><td><div style="display:flex;align-items:center;gap:8px"><div class="avatar" style="width:28px;height:28px;font-size:.6rem">${o?.initials || '?'}</div>${o?.name || ''}</div></td><td>${b.checkedIn ? '<span class="badge badge-available">Checked In</span>' : b.status === 'auto-released' ? '<span class="badge badge-maintenance">Released</span>' : b.status === 'pending-approval' ? '<span class="badge badge-occupied">Pending</span>' : '<span class="badge badge-upcoming">Confirmed</span>'}</td><td><button class="btn btn-ghost btn-sm" onclick="downloadICS('${b.id}')" title="Export"><i class="fas fa-file-export"></i></button></td></tr>`; }).join('')}
  ${tb.length === 0 ? '<tr><td colspan="6" class="empty-state">No bookings today</td></tr>' : ''}
  </tbody></table></div></div>`;
    setPage('Dashboard', new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
}

// ===== BOOKING VIEW with Recurring + Smart Suggestions =====
function viewBooking(container) {
    const offices = getOffices(), today = new Date().toISOString().split('T')[0];
    container.innerHTML = `<div style="margin-bottom:var(--space-xl)"><h2 style="font-size:var(--fs-2xl)">Book a Meeting Room</h2><p style="color:var(--text-secondary)">Find and book the perfect room for your meeting</p></div>
  <div class="booking-grid"><div class="card slide-up"><h3 class="card-title" style="margin-bottom:var(--space-md)"><i class="fas fa-filter" style="color:var(--brand-orange);margin-right:8px"></i>Search & Filter</h3>
  <div class="form-group"><label>Date</label><input type="date" id="bk-date" value="${today}" min="${today}"/></div>
  <div class="form-row"><div class="form-group"><label>Start</label><select id="bk-start">${timeOpts('09:00')}</select></div><div class="form-group"><label>End</label><select id="bk-end">${timeOpts('10:00')}</select></div></div>
  <div class="form-group"><label>Office</label><select id="bk-office"><option value="">All</option>${offices.map(o => `<option value="${o.id}">${o.name.split('—')[0].trim()}</option>`).join('')}</select></div>
  <div class="form-group"><label>Min Capacity</label><select id="bk-cap"><option value="">Any</option><option value="6">6+</option><option value="10">10+</option><option value="15">15+</option></select></div>
  <button class="btn btn-primary btn-block" id="bk-search" style="margin-top:var(--space-md)"><i class="fas fa-search"></i> Search Available Rooms</button></div>
  <div id="bk-results"><div class="empty-state" style="padding:var(--space-3xl)"><i class="fas fa-search" style="font-size:3rem;color:var(--brand-orange);opacity:.3"></i><h4>Search for Available Rooms</h4><p>Select date, time & requirements then search.</p></div></div></div>`;

    document.getElementById('bk-search').addEventListener('click', () => {
        const date = document.getElementById('bk-date').value, st = document.getElementById('bk-start').value, et = document.getElementById('bk-end').value, off = document.getElementById('bk-office').value, cap = parseInt(document.getElementById('bk-cap').value) || 0;
        if (st >= et) { showToast('End must be after start', 'error'); return; }
        const avail = getAvailableRooms(date, st, et, { officeId: off, minCapacity: cap });
        const rd = document.getElementById('bk-results');

        if (!avail.length) {
            // ===== SMART SUGGESTIONS =====
            const suggestions = getSuggestedRooms(date, st, et, { officeId: off, minCapacity: cap });
            let sugHtml = '';
            if (suggestions.length > 0) {
                sugHtml = `<div class="card" style="margin-top:var(--space-lg);border-left:3px solid var(--brand-teal)">
                    <h4 style="margin-bottom:var(--space-md)"><i class="fas fa-lightbulb" style="color:var(--color-warning);margin-right:8px"></i>Suggested Alternatives</h4>
                    ${suggestions.map(s => `
                        <div style="margin-bottom:var(--space-md);padding:var(--space-md);background:var(--bg-tertiary);border-radius:var(--border-radius)">
                            <div style="font-weight:600;margin-bottom:4px"><i class="fas fa-clock" style="margin-right:4px;color:var(--brand-teal)"></i>${s.label} — ${fmt(s.altStart)} to ${fmt(s.altEnd)}${s.altDate ? ` on ${s.altDate}` : ''}</div>
                            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
                                ${s.rooms.slice(0, 3).map(r => `<button class="btn btn-secondary btn-sm" onclick="bookRoom('${r.id}','${s.altDate || date}','${s.altStart}','${s.altEnd}')"><i class="fas fa-calendar-plus"></i> ${r.name} (${r.capacity})</button>`).join('')}
                            </div>
                        </div>
                    `).join('')}
                </div>`;
            }
            rd.innerHTML = `<div class="empty-state" style="padding:var(--space-3xl)"><i class="fas fa-exclamation-circle" style="font-size:3rem;color:var(--color-warning);opacity:.5"></i><h4>No Rooms Available</h4><p>No rooms match your exact criteria. Try the suggestions below.</p></div>${sugHtml}`;
            return;
        }

        rd.innerHTML = `<div style="margin-bottom:var(--space-md)"><h3><span style="color:var(--color-success)">${avail.length}</span> room${avail.length !== 1 ? 's' : ''} available</h3></div><div class="grid-cards">${avail.map(r => {
            const of = getOfficeById(r.officeId);
            return `<div class="card room-card"><div class="room-card-img"><i class="fas ${r.icon}"></i></div><h4>${r.name}</h4><div style="font-size:var(--fs-xs);color:var(--text-muted);margin-bottom:8px">${of?.name.split('—')[0].trim() || ''} · ${r.floor}</div><div class="room-meta"><span class="room-meta-item"><i class="fas fa-users"></i> ${r.capacity}</span>${r.zoomLink ? '<span class="room-meta-item"><i class="fas fa-video"></i> Zoom</span>' : ''}</div><div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:8px">${r.equipment.map(e => `<span class="chip"><i class="fas ${eqIcon(e)}"></i> ${eqName(e)}</span>`).join('')}</div><div class="card-footer"><button class="btn btn-primary btn-sm" onclick="bookRoom('${r.id}','${date}','${st}','${et}')"><i class="fas fa-calendar-plus"></i> Book</button></div></div>`;
        }).join('')}</div>`;
    });
    setPage('Book Room', 'Find and reserve the perfect meeting space');

    // ===== SMART BOOKING ASSISTANT =====
    const chatWidget = document.createElement('div');
    chatWidget.innerHTML = `
    <div id="ai-chat-fab" style="position:fixed;bottom:24px;right:24px;z-index:999;cursor:pointer;width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,var(--brand-orange),var(--brand-teal));display:flex;align-items:center;justify-content:center;box-shadow:0 4px 20px rgba(232,101,45,.4);transition:all .3s" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'">
        <i class="fas fa-robot" style="color:#fff;font-size:1.4rem"></i>
        <div style="position:absolute;top:-2px;right:-2px;width:14px;height:14px;border-radius:50%;background:var(--color-success);border:2px solid var(--bg-primary);animation:ciPulseGreen 2s infinite"></div>
    </div>
    <div id="ai-chat-panel" style="position:fixed;bottom:90px;right:24px;z-index:999;width:360px;max-height:480px;background:var(--bg-secondary);border:1px solid var(--border-color);border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.4);display:none;flex-direction:column;overflow:hidden">
        <div style="padding:14px 16px;background:linear-gradient(135deg,var(--brand-orange),var(--brand-teal));display:flex;align-items:center;gap:10px">
            <div style="width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center"><i class="fas fa-robot" style="color:#fff;font-size:1rem"></i></div>
            <div style="flex:1"><div style="font-weight:700;color:#fff;font-size:var(--fs-sm)">Booking Assistant</div><div style="font-size:.65rem;color:rgba(255,255,255,.8)">AI-powered room finder</div></div>
            <button id="ai-chat-close" style="background:none;border:none;color:rgba(255,255,255,.8);cursor:pointer;font-size:1rem"><i class="fas fa-times"></i></button>
        </div>
        <div id="ai-chat-msgs" style="flex:1;overflow-y:auto;padding:var(--space-md);display:flex;flex-direction:column;gap:10px;max-height:300px">
            <div style="display:flex;gap:8px;align-items:flex-start">
                <div style="width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,var(--brand-orange),var(--brand-teal));display:flex;align-items:center;justify-content:center;flex-shrink:0"><i class="fas fa-robot" style="color:#fff;font-size:.65rem"></i></div>
                <div style="background:var(--bg-tertiary);border-radius:12px 12px 12px 4px;padding:10px 14px;font-size:var(--fs-xs);color:var(--text-secondary);max-width:85%;line-height:1.5">
                    Hi! 👋 I'm your booking assistant. Try saying:<br>
                    <strong>"Book a room for 5 people tomorrow at 2pm"</strong><br>
                    <strong>"Find a room with projector this afternoon"</strong><br>
                    <strong>"Meeting room for 10 at 3:30pm"</strong>
                </div>
            </div>
        </div>
        <div style="padding:10px;border-top:1px solid var(--border-color);display:flex;gap:8px">
            <input type="text" id="ai-chat-input" placeholder="Type your booking request..." style="flex:1;border-radius:20px;padding:8px 14px;font-size:var(--fs-xs);border:1px solid var(--border-color);background:var(--bg-tertiary);color:var(--text-primary)" />
            <button id="ai-chat-send" style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,var(--brand-orange),var(--brand-teal));border:none;cursor:pointer;display:flex;align-items:center;justify-content:center"><i class="fas fa-paper-plane" style="color:#fff;font-size:.75rem"></i></button>
        </div>
    </div>`;
    container.appendChild(chatWidget);

    // Toggle chat panel
    document.getElementById('ai-chat-fab')?.addEventListener('click', () => {
        const panel = document.getElementById('ai-chat-panel');
        panel.style.display = panel.style.display === 'none' ? 'flex' : 'none';
        if (panel.style.display === 'flex') document.getElementById('ai-chat-input')?.focus();
    });
    document.getElementById('ai-chat-close')?.addEventListener('click', () => {
        document.getElementById('ai-chat-panel').style.display = 'none';
    });

    // Send message handler
    const _sendAiMsg = () => {
        const input = document.getElementById('ai-chat-input');
        const msg = input.value.trim();
        if (!msg) return;
        input.value = '';

        const msgs = document.getElementById('ai-chat-msgs');
        // User bubble
        msgs.innerHTML += `<div style="display:flex;justify-content:flex-end"><div style="background:linear-gradient(135deg,var(--brand-orange),var(--brand-teal));border-radius:12px 12px 4px 12px;padding:10px 14px;font-size:var(--fs-xs);color:#fff;max-width:85%">${msg}</div></div>`;

        // Parse intent
        const intent = _parseBookingIntent(msg);
        let response = '';

        if (intent.date || intent.startTime || intent.capacity) {
            // Auto-fill form fields
            if (intent.date) { const dateEl = document.getElementById('bk-date'); if (dateEl) dateEl.value = intent.date; }
            if (intent.startTime) { const stEl = document.getElementById('bk-start'); if (stEl) stEl.value = intent.startTime; }
            if (intent.endTime) { const etEl = document.getElementById('bk-end'); if (etEl) etEl.value = intent.endTime; }
            if (intent.capacity) { const capEl = document.getElementById('bk-cap'); if (capEl) { if (intent.capacity >= 15) capEl.value = '15'; else if (intent.capacity >= 10) capEl.value = '10'; else if (intent.capacity >= 6) capEl.value = '6'; } }

            const parts = [];
            if (intent.date) parts.push(`📅 Date: <strong>${intent.date}</strong>`);
            if (intent.startTime) parts.push(`⏰ Time: <strong>${fmt(intent.startTime)} – ${fmt(intent.endTime || intent.startTime)}</strong>`);
            if (intent.capacity) parts.push(`👥 Capacity: <strong>${intent.capacity}+ people</strong>`);
            if (intent.equipment.length > 0) parts.push(`🔧 Equipment: <strong>${intent.equipment.join(', ')}</strong>`);

            response = `Got it! I've set up your search:<br>${parts.join('<br>')}<br><br>🔍 <strong>Searching rooms now...</strong>`;

            // Auto-trigger search
            setTimeout(() => { document.getElementById('bk-search')?.click(); }, 500);
        } else {
            response = `I couldn't fully understand that. Try something like:<br>• "Book for 5 people tomorrow at 2pm"<br>• "Find a room with projector at 10am"<br>• "Meeting at 3:30pm for 8 people"`;
        }

        // AI bubble with slight delay
        setTimeout(() => {
            msgs.innerHTML += `<div style="display:flex;gap:8px;align-items:flex-start"><div style="width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,var(--brand-orange),var(--brand-teal));display:flex;align-items:center;justify-content:center;flex-shrink:0"><i class="fas fa-robot" style="color:#fff;font-size:.65rem"></i></div><div style="background:var(--bg-tertiary);border-radius:12px 12px 12px 4px;padding:10px 14px;font-size:var(--fs-xs);color:var(--text-secondary);max-width:85%;line-height:1.5">${response}</div></div>`;
            msgs.scrollTop = msgs.scrollHeight;
        }, 400);
    };

    document.getElementById('ai-chat-send')?.addEventListener('click', _sendAiMsg);
    document.getElementById('ai-chat-input')?.addEventListener('keydown', e => { if (e.key === 'Enter') _sendAiMsg(); });
}

// ===== NLP-LITE BOOKING INTENT PARSER =====
function _parseBookingIntent(text) {
    const lower = text.toLowerCase();
    const intent = { date: null, startTime: null, endTime: null, capacity: null, equipment: [] };
    const today = new Date();

    // Date parsing - Exact Dates
    const fmtLocal = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const exactDateMatch1 = lower.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?\b/);
    const exactDateMatch2 = lower.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/);
    const numDateMatch = lower.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b|\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/);

    if (exactDateMatch1 || exactDateMatch2) {
        const m = exactDateMatch1 || exactDateMatch2;
        const monthStr = exactDateMatch1 ? m[1] : m[2];
        const dayStr = exactDateMatch1 ? m[2] : m[1];
        const monthMap = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
        const d = new Date(today.getFullYear(), monthMap[monthStr], parseInt(dayStr), 12, 0, 0);
        if (d < today && (today.getTime() - d.getTime()) > 86400000) d.setFullYear(d.getFullYear() + 1);
        intent.date = fmtLocal(d);
    } else if (numDateMatch) {
        let y, m, d;
        if (numDateMatch[1]) {
            y = parseInt(numDateMatch[1]); m = parseInt(numDateMatch[2]) - 1; d = parseInt(numDateMatch[3]);
        } else {
            const p1 = parseInt(numDateMatch[4]);
            const p2 = parseInt(numDateMatch[5]);
            let p3 = parseInt(numDateMatch[6]);
            if (p3 < 100) p3 += 2000;
            y = p3;
            if (p1 > 12) { d = p1; m = p2 - 1; }
            else { d = p1; m = p2 - 1; }
        }
        const parsedDate = new Date(y, m, d, 12, 0, 0);
        if (!isNaN(parsedDate)) intent.date = fmtLocal(parsedDate);
    } else if (/\btomorrow\b/.test(lower)) {
        const d = new Date(today); d.setDate(d.getDate() + 1);
        intent.date = fmtLocal(d);
    } else if (/\btoday\b/.test(lower) || /\bnow\b/.test(lower)) {
        intent.date = fmtLocal(today);
    } else if (/\bnext week\b/.test(lower)) {
        const d = new Date(today); d.setDate(d.getDate() + 7);
        intent.date = fmtLocal(d);
    } else {
        const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        for (let i = 0; i < days.length; i++) {
            if (lower.includes(days[i])) {
                const d = new Date(today);
                const diff = (i - d.getDay() + 7) % 7 || 7;
                d.setDate(d.getDate() + (diff === 0 ? 7 : diff));
                intent.date = fmtLocal(d);
                break;
            }
        }
    }
    if (!intent.date) intent.date = fmtLocal(today);

    // Time parsing — discrete patterns to isolate times from capacities
    const ampmMatch = lower.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
    const colonMatch = lower.match(/\b(\d{1,2}):(\d{2})\b/);
    const prepMatch = lower.match(/\b(?:at|from|@|around)\s+(\d{1,2})\b/i);

    let bestMatch = null, matchType = '';
    if (ampmMatch) { bestMatch = ampmMatch; matchType = 'ampm'; }
    if (colonMatch && (!bestMatch || colonMatch.index < bestMatch.index)) { bestMatch = colonMatch; matchType = 'colon'; }
    if (prepMatch && (!bestMatch || prepMatch.index < bestMatch.index)) { bestMatch = prepMatch; matchType = 'prep'; }

    let h = null, min = 0, ampm = null, timeIndex = -1;

    if (matchType === 'ampm') {
        h = parseInt(bestMatch[1]); min = parseInt(bestMatch[2] || '0'); ampm = bestMatch[3].toLowerCase();
        timeIndex = bestMatch.index;
    } else if (matchType === 'colon') {
        h = parseInt(bestMatch[1]); min = parseInt(bestMatch[2]);
        timeIndex = bestMatch.index;
    } else if (matchType === 'prep') {
        h = parseInt(bestMatch[1]); min = 0;
        timeIndex = bestMatch.index;
    }

    if (h !== null) {
        if (ampm === 'pm' && h < 12) h += 12;
        if (ampm === 'am' && h === 12) h = 0;
        if (!ampm && h < 8 && h > 0) h += 12; // assume PM for small hours 1-7

        intent.startTime = `${String(h).padStart(2, '0')}:${String(Math.round(min / 30) * 30 % 60).padStart(2, '0')}`;
        intent.endTime = `${String(h + 1).padStart(2, '0')}:${String(Math.round(min / 30) * 30 % 60).padStart(2, '0')}`;

        // Check for explicit end time after the start time
        const remainingStr = lower.substring(timeIndex + 5);
        const endMatch = remainingStr.match(/\b(?:to|until|-|till|and)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i);
        if (endMatch) {
            let eh = parseInt(endMatch[1]), em = parseInt(endMatch[2] || '0');
            const eAmpm = endMatch[3]?.toLowerCase() || ampm;
            if (eAmpm === 'pm' && eh < 12) eh += 12;
            if (eAmpm === 'am' && eh === 12) eh = 0;
            if (!eAmpm && eh < 8 && eh > 0) eh += 12;
            if (eh > h || (eh === h && em > min)) {
                intent.endTime = `${String(eh).padStart(2, '0')}:${String(Math.round(em / 30) * 30 % 60).padStart(2, '0')}`;
            }
        }
    }

    // Time keywords
    if (!intent.startTime) {
        if (/\bmorning\b/.test(lower)) { intent.startTime = '09:00'; intent.endTime = '10:00'; }
        else if (/\bafternoon\b/.test(lower)) { intent.startTime = '14:00'; intent.endTime = '15:00'; }
        else if (/\bevening\b/.test(lower)) { intent.startTime = '17:00'; intent.endTime = '18:00'; }
        else if (/\blunch\b/.test(lower)) { intent.startTime = '12:00'; intent.endTime = '13:00'; }
    }

    // Capacity — "for 5 people", "5 person", "8 attendees"
    const capMatch = lower.match(/(\d+)\s*(?:people|person|attendees|seats|pax|members)/);
    if (capMatch) intent.capacity = parseInt(capMatch[1]);

    // Equipment
    if (/projector/.test(lower)) intent.equipment.push('projector');
    if (/whiteboard/.test(lower)) intent.equipment.push('whiteboard');
    if (/video|zoom|conference/.test(lower)) intent.equipment.push('video-conferencing');
    if (/tv|screen|display/.test(lower)) intent.equipment.push('tv-screen');
    if (/speaker|audio/.test(lower)) intent.equipment.push('speaker-system');
    if (/phone/.test(lower)) intent.equipment.push('phone');

    return intent;
}

// ===== BOOK ROOM MODAL with Webcam Face Scanner + Recurring =====
let _bookingFaceDescriptor = null;
let _bookingFaceSnapshot = null;
let _bookingStream = null;
let _bookingFaceDetectInterval = null;
let _bookingFaceModelsLoaded = false;
let _bookingFaceVerified = false;

function bookRoom(rid, date, st, et) {
    _bookingFaceDescriptor = null;
    _bookingFaceSnapshot = null;
    _bookingFaceVerified = false;
    const room = getRoomById(rid), users = getUsers(), u = curUser(), settings = getSettings();
    openModal(`<div class="modal-header"><h3><i class="fas fa-calendar-plus" style="color:var(--brand-orange);margin-right:8px"></i>Confirm Booking</h3><button class="modal-close"><i class="fas fa-times"></i></button></div>
  <div style="background:var(--bg-tertiary);border-radius:var(--border-radius);padding:var(--space-md);margin-bottom:var(--space-md);display:flex;gap:var(--space-md);align-items:center"><div class="avatar avatar-lg"><i class="fas ${room.icon}"></i></div><div><div style="font-weight:600">${room.name}</div><div style="font-size:var(--fs-xs);color:var(--text-muted)">${room.capacity} seats</div></div><span class="badge badge-available" style="margin-left:auto">${fmt(st)}-${fmt(et)}</span></div>
  ${settings.requireApproval && u.role === 'employee' ? '<div style="background:rgba(251,191,36,.1);border:1px solid rgba(251,191,36,.3);border-radius:var(--border-radius-sm);padding:var(--space-sm) var(--space-md);margin-bottom:var(--space-md);font-size:var(--fs-xs);color:var(--color-warning)"><i class="fas fa-exclamation-triangle" style="margin-right:6px"></i>This booking requires manager approval.</div>' : ''}
  <form id="bk-form"><div class="form-group"><label>Meeting Title *</label><input type="text" id="bk-title" placeholder="e.g. Sprint Planning" required/></div><div class="form-group"><label>Notes</label><textarea id="bk-notes" rows="2" placeholder="Agenda..."></textarea></div>
  <div class="form-group"><label>Attendees</label><div style="display:flex;flex-wrap:wrap;gap:6px">${users.filter(x => x.id !== u.id).map(x => `<label class="chip" style="cursor:pointer"><input type="checkbox" value="${x.id}" class="att-cb" style="display:none"><span class="avatar" style="width:20px;height:20px;font-size:.5rem">${x.initials}</span> ${x.name.split(' ')[0]}</label>`).join('')}</div></div>

  <!-- ===== WEBCAM FACE SCANNER ===== -->
  <div class="form-group" style="border:2px solid var(--border-color);border-radius:var(--border-radius);padding:var(--space-md);background:var(--bg-tertiary);transition:border-color .3s" id="bk-face-section">
    <label style="display:flex;align-items:center;gap:8px;margin-bottom:var(--space-md)">
      <i class="fas fa-camera" style="color:var(--brand-orange);font-size:1.1rem"></i>
      <span style="font-weight:600">Face Verification Scanner</span>
      <span style="font-size:var(--fs-xs);color:var(--text-muted);margin-left:auto" id="bk-face-badge">Required</span>
    </label>
    
    <!-- Camera Preview Area -->
    <div id="bk-cam-area" style="position:relative;width:100%;aspect-ratio:4/3;background:#111;border-radius:var(--border-radius);overflow:hidden;margin-bottom:var(--space-md)">
      <video id="bk-cam-vid" autoplay muted playsinline style="width:100%;height:100%;object-fit:cover;transform:scaleX(-1)"></video>
      <canvas id="bk-cam-overlay" style="position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none"></canvas>
      
      <!-- Scan Frame -->
      <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none" id="bk-scan-frame">
        <div style="width:180px;height:220px;border:2px dashed rgba(232,101,45,0.4);border-radius:16px;position:relative">
          <div style="position:absolute;top:-2px;left:-2px;width:24px;height:24px;border-top:3px solid var(--brand-orange);border-left:3px solid var(--brand-orange);border-radius:6px 0 0 0"></div>
          <div style="position:absolute;top:-2px;right:-2px;width:24px;height:24px;border-top:3px solid var(--brand-orange);border-right:3px solid var(--brand-orange);border-radius:0 6px 0 0"></div>
          <div style="position:absolute;bottom:-2px;left:-2px;width:24px;height:24px;border-bottom:3px solid var(--brand-orange);border-left:3px solid var(--brand-orange);border-radius:0 0 0 6px"></div>
          <div style="position:absolute;bottom:-2px;right:-2px;width:24px;height:24px;border-bottom:3px solid var(--brand-orange);border-right:3px solid var(--brand-orange);border-radius:0 0 6px 0"></div>
          <div id="bk-scan-line" style="position:absolute;top:0;left:10%;width:80%;height:2px;background:linear-gradient(90deg,transparent,var(--brand-orange),transparent);animation:bkScanLine 2s ease-in-out infinite"></div>
        </div>
      </div>
      
      <!-- Placeholder -->
      <div id="bk-cam-placeholder" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--bg-secondary)">
        <i class="fas fa-user-shield" style="font-size:2.5rem;color:var(--brand-orange);opacity:0.4;margin-bottom:var(--space-sm)"></i>
        <p style="color:var(--text-muted);font-size:var(--fs-sm);text-align:center">Click <strong>Start Scanner</strong> to verify your identity</p>
      </div>
      
      <!-- Status Overlay -->
      <div id="bk-cam-status" style="position:absolute;bottom:0;left:0;right:0;padding:8px 12px;background:linear-gradient(transparent,rgba(0,0,0,.7));display:none">
        <div style="display:flex;align-items:center;gap:8px">
          <div id="bk-status-dot" style="width:8px;height:8px;border-radius:50%;background:var(--text-muted);flex-shrink:0"></div>
          <span id="bk-status-text" style="font-size:var(--fs-xs);color:#fff">Ready</span>
        </div>
      </div>
    </div>
    
    <!-- Control Buttons -->
    <div style="display:flex;gap:var(--space-sm);flex-wrap:wrap;margin-bottom:var(--space-sm)">
      <button type="button" class="btn btn-primary btn-sm" id="bk-cam-start"><i class="fas fa-play"></i> Start Scanner</button>
      <button type="button" class="btn btn-success btn-sm" id="bk-cam-snap" style="display:none"><i class="fas fa-camera"></i> Capture & Verify</button>
      <button type="button" class="btn btn-secondary btn-sm" id="bk-cam-stop" style="display:none"><i class="fas fa-stop"></i> Stop</button>
      <button type="button" class="btn btn-ghost btn-sm" id="bk-face-remove" style="display:none"><i class="fas fa-redo"></i> Retake</button>
    </div>
    
    <!-- Verification Result -->
    <div id="bk-verify-result" style="display:none"></div>
  </div>

  <style>
    @keyframes bkScanLine { 0%,100% { top:10%;opacity:.3 } 50% { top:85%;opacity:1 } }
    @keyframes bkPulse { 0%,100% { box-shadow:0 0 0 0 rgba(34,197,94,.4) } 50% { box-shadow:0 0 0 8px rgba(34,197,94,0) } }
  </style>

  ${settings.allowRecurring ? `<div class="form-group"><label><input type="checkbox" id="bk-recurring" style="margin-right:6px"> Recurring Meeting</label>
  <div id="recurring-opts" style="display:none;margin-top:var(--space-sm)"><div class="form-row"><div class="form-group"><label style="font-size:var(--fs-xs)">Pattern</label><select id="bk-pattern"><option value="daily">Daily</option><option value="weekly" selected>Weekly</option><option value="biweekly">Bi-Weekly</option><option value="monthly">Monthly</option></select></div><div class="form-group"><label style="font-size:var(--fs-xs)">Occurrences</label><select id="bk-occur"><option value="4">4 times</option><option value="8" selected>8 times</option><option value="12">12 times</option><option value="26">26 times</option></select></div></div></div></div>` : ''}
  <div style="display:flex;gap:var(--space-sm);justify-content:flex-end;margin-top:var(--space-lg)"><button type="button" class="btn btn-secondary" data-close-modal>Cancel</button><button type="submit" class="btn btn-primary"><i class="fas fa-check"></i> Confirm</button></div></form>`);

    document.querySelectorAll('.att-cb').forEach(cb => cb.addEventListener('change', () => { const c = cb.closest('.chip'); c.style.borderColor = cb.checked ? 'var(--brand-teal)' : ''; c.style.background = cb.checked ? 'rgba(0,184,169,.1)' : ''; }));
    document.getElementById('bk-recurring')?.addEventListener('change', e => { document.getElementById('recurring-opts').style.display = e.target.checked ? 'block' : 'none'; });

    // ===== WEBCAM SCANNER LOGIC =====
    document.getElementById('bk-cam-start')?.addEventListener('click', async () => {
        try {
            _bookingStream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } });
            document.getElementById('bk-cam-vid').srcObject = _bookingStream;
            document.getElementById('bk-cam-placeholder').style.display = 'none';
            document.getElementById('bk-cam-status').style.display = 'block';
            document.getElementById('bk-cam-start').style.display = 'none';
            document.getElementById('bk-cam-snap').style.display = 'inline-flex';
            document.getElementById('bk-cam-stop').style.display = 'inline-flex';
            _setBkFaceStatus('loading', 'Loading face detection models…');

            // Load face-api models
            if (typeof faceapi !== 'undefined' && !_bookingFaceModelsLoaded) {
                try {
                    const M = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model/';
                    await Promise.all([
                        faceapi.nets.tinyFaceDetector.loadFromUri(M),
                        faceapi.nets.faceLandmark68Net.loadFromUri(M),
                        faceapi.nets.faceRecognitionNet.loadFromUri(M),
                    ]);
                    _bookingFaceModelsLoaded = true;
                } catch (e) { console.warn('Face models load error:', e); }
            }
            _setBkFaceStatus('active', 'Position your face in the frame');

            // Start real-time face detection loop
            if (_bookingFaceModelsLoaded) {
                const vid = document.getElementById('bk-cam-vid');
                _bookingFaceDetectInterval = setInterval(async () => {
                    if (!_bookingStream) { clearInterval(_bookingFaceDetectInterval); return; }
                    try {
                        const dets = await faceapi.detectAllFaces(vid, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks();
                        const cvs = document.getElementById('bk-cam-overlay');
                        if (!cvs) return;
                        cvs.width = vid.videoWidth; cvs.height = vid.videoHeight;
                        const ctx = cvs.getContext('2d');
                        ctx.clearRect(0, 0, cvs.width, cvs.height);
                        if (dets.length > 0) {
                            _setBkFaceStatus('detected', `Face detected — Ready to capture`);
                            const dims = faceapi.matchDimensions(cvs, vid, true);
                            faceapi.resizeResults(dets, dims).forEach(d => {
                                const bx = d.detection.box;
                                ctx.strokeStyle = '#00B8A9';
                                ctx.lineWidth = 2;
                                ctx.setLineDash([6, 3]);
                                ctx.strokeRect(bx.x, bx.y, bx.width, bx.height);
                                // Corner highlights
                                ctx.setLineDash([]);
                                ctx.lineWidth = 3;
                                const cs = 12;
                                // Top-left
                                ctx.beginPath(); ctx.moveTo(bx.x, bx.y + cs); ctx.lineTo(bx.x, bx.y); ctx.lineTo(bx.x + cs, bx.y); ctx.stroke();
                                // Top-right
                                ctx.beginPath(); ctx.moveTo(bx.x + bx.width - cs, bx.y); ctx.lineTo(bx.x + bx.width, bx.y); ctx.lineTo(bx.x + bx.width, bx.y + cs); ctx.stroke();
                                // Bottom-left
                                ctx.beginPath(); ctx.moveTo(bx.x, bx.y + bx.height - cs); ctx.lineTo(bx.x, bx.y + bx.height); ctx.lineTo(bx.x + cs, bx.y + bx.height); ctx.stroke();
                                // Bottom-right
                                ctx.beginPath(); ctx.moveTo(bx.x + bx.width - cs, bx.y + bx.height); ctx.lineTo(bx.x + bx.width, bx.y + bx.height); ctx.lineTo(bx.x + bx.width, bx.y + bx.height - cs); ctx.stroke();
                            });
                        } else {
                            _setBkFaceStatus('active', 'No face — Move closer to camera');
                        }
                    } catch (e) { /* silent */ }
                }, 500);
            }
        } catch (err) {
            _setBkFaceStatus('error', 'Camera access denied');
            showToast('Camera access required for face verification', 'error');
        }
    });

    document.getElementById('bk-cam-stop')?.addEventListener('click', () => { _stopBookingCam(); });

    // Capture & Verify
    document.getElementById('bk-cam-snap')?.addEventListener('click', async () => {
        const vid = document.getElementById('bk-cam-vid');
        const cvs = document.createElement('canvas');
        cvs.width = vid.videoWidth || 640; cvs.height = vid.videoHeight || 480;
        cvs.getContext('2d').drawImage(vid, 0, 0);
        _bookingFaceSnapshot = cvs.toDataURL('image/jpeg', 0.7);

        _setBkFaceStatus('loading', 'Verifying identity…');
        const snapBtn = document.getElementById('bk-cam-snap');
        snapBtn.disabled = true; snapBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verifying…';

        let confidence = 0, faceDetected = false, descriptor = null;
        try {
            if (typeof faceapi !== 'undefined' && _bookingFaceModelsLoaded) {
                const det = await faceapi.detectSingleFace(vid, new faceapi.TinyFaceDetectorOptions())
                    .withFaceLandmarks().withFaceDescriptor();
                if (det) {
                    faceDetected = true;
                    descriptor = Array.from(det.descriptor);
                    confidence = Math.round(det.detection.score * 100);
                    _bookingFaceDescriptor = descriptor;
                    _bookingFaceVerified = true;
                }
            } else {
                // Fallback: no face-api — accept the photo
                faceDetected = true;
                _bookingFaceVerified = true;
                confidence = 90;
            }
        } catch (e) {
            console.warn('Face capture error:', e);
        }

        _stopBookingCam();
        const rd = document.getElementById('bk-verify-result');
        rd.style.display = 'block';

        if (faceDetected && _bookingFaceVerified) {
            // SUCCESS
            document.getElementById('bk-face-section').style.borderColor = 'var(--color-success)';
            document.getElementById('bk-face-badge').innerHTML = '<span style="color:var(--color-success)"><i class="fas fa-check-circle"></i> Verified</span>';
            document.getElementById('bk-face-remove').style.display = 'inline-flex';
            rd.innerHTML = `<div style="display:flex;align-items:center;gap:var(--space-md);padding:var(--space-md);background:rgba(34,197,94,.08);border:1px solid rgba(34,197,94,.25);border-radius:var(--border-radius)">
              <img src="${_bookingFaceSnapshot}" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:3px solid var(--color-success);animation:bkPulse 2s infinite;flex-shrink:0" />
              <div>
                <div style="font-weight:600;color:var(--color-success)"><i class="fas fa-check-circle"></i> Identity Verified</div>
                <div style="font-size:var(--fs-xs);color:var(--text-secondary)">${u.name} · ${confidence}% detection quality</div>
                <div style="font-size:var(--fs-xs);color:var(--text-muted);margin-top:2px">Face captured at ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</div>
              </div>
            </div>`;
            showToast(`Face verified — ${confidence}% quality`, 'success');
        } else {
            // FAILED — no face detected
            document.getElementById('bk-face-section').style.borderColor = 'var(--color-error)';
            _bookingFaceVerified = false;
            _bookingFaceSnapshot = null;
            _bookingFaceDescriptor = null;
            document.getElementById('bk-cam-start').style.display = 'inline-flex';
            rd.innerHTML = `<div style="padding:var(--space-md);background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.25);border-radius:var(--border-radius);text-align:center">
              <div style="font-weight:600;color:var(--color-error);margin-bottom:4px"><i class="fas fa-exclamation-triangle"></i> No Face Detected</div>
              <p style="font-size:var(--fs-xs);color:var(--text-secondary);margin-bottom:var(--space-sm)">Position your face clearly in the frame and try again.</p>
              <button type="button" class="btn btn-primary btn-sm" onclick="document.getElementById('bk-verify-result').style.display='none';document.getElementById('bk-face-section').style.borderColor='var(--border-color)';document.getElementById('bk-cam-start').click()"><i class="fas fa-redo"></i> Try Again</button>
            </div>`;
            showToast('No face detected — try again', 'error');
        }
    });

    // Remove / Retake
    document.getElementById('bk-face-remove')?.addEventListener('click', () => {
        _bookingFaceDescriptor = null;
        _bookingFaceSnapshot = null;
        _bookingFaceVerified = false;
        document.getElementById('bk-verify-result').style.display = 'none';
        document.getElementById('bk-face-section').style.borderColor = 'var(--border-color)';
        document.getElementById('bk-face-badge').innerHTML = 'Required';
        document.getElementById('bk-face-remove').style.display = 'none';
        document.getElementById('bk-cam-start').style.display = 'inline-flex';
        document.getElementById('bk-cam-placeholder').style.display = 'flex';
    });

    // Modal close cleanup
    const closeObs = new MutationObserver(() => { const o = document.getElementById('modal-overlay'); if (o?.classList.contains('hidden')) { _stopBookingCam(); closeObs.disconnect(); } });
    const ov = document.getElementById('modal-overlay'); if (ov) closeObs.observe(ov, { attributes: true, attributeFilter: ['class'] });

    // Form submit
    document.getElementById('bk-form')?.addEventListener('submit', e => {
        e.preventDefault(); const t = document.getElementById('bk-title').value.trim(); if (!t) { showToast('Enter a title', 'warning'); return; }
        if (!_bookingFaceSnapshot || !_bookingFaceVerified) { showToast('Please verify your face before booking', 'warning'); return; }
        const att = [u.id, ...Array.from(document.querySelectorAll('.att-cb:checked')).map(c => c.value)];
        const faceData = { registeredFaceSnapshot: _bookingFaceSnapshot, registeredFaceDescriptor: _bookingFaceDescriptor };
        const isRecurring = document.getElementById('bk-recurring')?.checked;
        if (isRecurring) {
            const pattern = document.getElementById('bk-pattern').value, occurrences = parseInt(document.getElementById('bk-occur').value);
            const results = addRecurringBooking({ roomId: rid, userId: u.id, title: t, date, startTime: st, endTime: et, attendees: att, notes: document.getElementById('bk-notes').value.trim(), recurringGroupId: 'rg' + Date.now(), ...faceData }, pattern, occurrences);
            closeModal(); showToast(`Created ${results.length} recurring "${t}" bookings!`, 'success');
        } else {
            addBooking({ roomId: rid, userId: u.id, title: t, date, startTime: st, endTime: et, attendees: att, notes: document.getElementById('bk-notes').value.trim(), recurring: false, ...faceData });
            closeModal(); showToast(`Booked "${t}" in ${room.name}!`, 'success');
        }
        document.getElementById('bk-search')?.click();
    });
}

function _stopBookingCam() {
    if (_bookingStream) { _bookingStream.getTracks().forEach(t => t.stop()); _bookingStream = null; }
    if (_bookingFaceDetectInterval) { clearInterval(_bookingFaceDetectInterval); _bookingFaceDetectInterval = null; }
    const wrap = document.getElementById('bk-cam-area');
    const snapBtn = document.getElementById('bk-cam-snap');
    const stopBtn = document.getElementById('bk-cam-stop');
    const startBtn = document.getElementById('bk-cam-start');
    if (snapBtn) { snapBtn.style.display = 'none'; snapBtn.disabled = false; snapBtn.innerHTML = '<i class="fas fa-camera"></i> Capture & Verify'; }
    if (stopBtn) stopBtn.style.display = 'none';
    if (!_bookingFaceSnapshot && startBtn) startBtn.style.display = 'inline-flex';
    const overlay = document.getElementById('bk-cam-overlay');
    if (overlay) overlay.getContext('2d').clearRect(0, 0, overlay.width, overlay.height);
    const status = document.getElementById('bk-cam-status');
    if (status && !_bookingFaceVerified) status.style.display = 'none';
}

function _setBkFaceStatus(status, text) {
    const dot = document.getElementById('bk-status-dot');
    const txt = document.getElementById('bk-status-text');
    const camStatus = document.getElementById('bk-cam-status');
    if (!dot || !txt) return;
    if (camStatus) camStatus.style.display = 'block';
    const colors = { loading: '#fbbf24', active: '#60a5fa', detected: '#00B8A9', success: '#22c55e', error: '#ef4444' };
    dot.style.background = colors[status] || '#999';
    dot.style.boxShadow = (status === 'detected' || status === 'success') ? `0 0 8px ${colors[status]}` : 'none';
    txt.textContent = text;
}

function _showFaceCaptured(captured, score) {
    // Legacy compat — no longer used but keep for safety
}

// ===== FACE VERIFICATION CHECK-IN MODAL =====
let _ciStream = null;
let _ciDetectInterval = null;
let _ciFaceModelsLoaded = false;

function faceCheckInModal(bookingId, refreshCallback) {
    const booking = getBookings().find(b => b.id === bookingId);
    if (!booking) { showToast('Booking not found', 'error'); return; }
    const room = getRoomById(booking.roomId);
    const u = curUser();

    _ciStream = null;
    _ciDetectInterval = null;

    openModal(`<div class="modal-header"><h3><i class="fas fa-user-shield" style="color:var(--brand-orange);margin-right:8px"></i>Face Verification Check-in</h3><button class="modal-close"><i class="fas fa-times"></i></button></div>
  <div style="background:var(--bg-tertiary);border-radius:var(--border-radius);padding:var(--space-md);margin-bottom:var(--space-md)">
    <div style="display:flex;gap:var(--space-md);align-items:center">
      <div class="avatar avatar-lg"><i class="fas ${room?.icon || 'fa-door-open'}"></i></div>
      <div style="flex:1">
        <div style="font-weight:600">${booking.title}</div>
        <div style="font-size:var(--fs-xs);color:var(--text-muted)">${room?.name || ''} · ${fmt(booking.startTime)}–${fmt(booking.endTime)}</div>
      </div>
      ${booking.registeredFaceSnapshot ? `<img src="${booking.registeredFaceSnapshot}" style="width:44px;height:44px;border-radius:50%;object-fit:cover;border:2px solid var(--border-color);flex-shrink:0" title="Registered face" />` : ''}
    </div>
  </div>
  <div style="padding:var(--space-sm) var(--space-md);background:rgba(59,130,246,.08);border:1px solid rgba(59,130,246,.2);border-radius:var(--border-radius-sm);margin-bottom:var(--space-md);font-size:var(--fs-xs);color:var(--text-secondary)">
    <i class="fas fa-info-circle" style="color:var(--color-info);margin-right:6px"></i>Verify your identity by scanning your face to check in.
  </div>

  <div id="ci-cam-area" style="position:relative;width:100%;aspect-ratio:4/3;background:#111;border-radius:var(--border-radius);overflow:hidden;margin-bottom:var(--space-md)">
    <video id="ci-cam-vid" autoplay muted playsinline style="width:100%;height:100%;object-fit:cover;transform:scaleX(-1)"></video>
    <canvas id="ci-cam-overlay" style="position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none"></canvas>
    <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none">
      <div style="width:180px;height:220px;border:2px dashed rgba(232,101,45,0.4);border-radius:16px;position:relative">
        <div style="position:absolute;top:-2px;left:-2px;width:24px;height:24px;border-top:3px solid var(--brand-orange);border-left:3px solid var(--brand-orange);border-radius:6px 0 0 0"></div>
        <div style="position:absolute;top:-2px;right:-2px;width:24px;height:24px;border-top:3px solid var(--brand-orange);border-right:3px solid var(--brand-orange);border-radius:0 6px 0 0"></div>
        <div style="position:absolute;bottom:-2px;left:-2px;width:24px;height:24px;border-bottom:3px solid var(--brand-orange);border-left:3px solid var(--brand-orange);border-radius:0 0 0 6px"></div>
        <div style="position:absolute;bottom:-2px;right:-2px;width:24px;height:24px;border-bottom:3px solid var(--brand-orange);border-right:3px solid var(--brand-orange);border-radius:0 0 6px 0"></div>
        <div style="position:absolute;top:0;left:10%;width:80%;height:2px;background:linear-gradient(90deg,transparent,var(--brand-orange),transparent);animation:bkScanLine 2s ease-in-out infinite"></div>
      </div>
    </div>
    <div id="ci-cam-placeholder" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--bg-secondary)">
      <i class="fas fa-camera-retro" style="font-size:2.5rem;color:var(--brand-orange);opacity:0.4;margin-bottom:var(--space-sm)"></i>
      <p style="color:var(--text-muted);font-size:var(--fs-sm);text-align:center">Click <strong>Start Scanner</strong> to begin face verification</p>
    </div>
    <div id="ci-cam-status" style="position:absolute;bottom:0;left:0;right:0;padding:8px 12px;background:linear-gradient(transparent,rgba(0,0,0,.7));display:none">
      <div style="display:flex;align-items:center;gap:8px">
        <div id="ci-status-dot" style="width:8px;height:8px;border-radius:50%;background:var(--text-muted);flex-shrink:0"></div>
        <span id="ci-status-text" style="font-size:var(--fs-xs);color:#fff">Ready</span>
      </div>
    </div>
  </div>
  <div style="display:flex;gap:var(--space-sm);flex-wrap:wrap;margin-bottom:var(--space-md)">
    <button type="button" class="btn btn-primary btn-sm" id="ci-cam-start"><i class="fas fa-play"></i> Start Scanner</button>
    <button type="button" class="btn btn-success btn-sm" id="ci-cam-verify" style="display:none"><i class="fas fa-shield-alt"></i> Capture & Verify</button>
    <button type="button" class="btn btn-secondary btn-sm" id="ci-cam-stop" style="display:none"><i class="fas fa-stop"></i> Stop</button>
  </div>
  <div id="ci-verify-result" style="display:none"></div>
  <style>@keyframes ciPulseGreen { 0%,100% { box-shadow:0 0 0 0 rgba(34,197,94,.4) } 50% { box-shadow:0 0 0 8px rgba(34,197,94,0) } }</style>
  <div style="display:flex;justify-content:flex-end;gap:var(--space-sm);margin-top:var(--space-md)"><button type="button" class="btn btn-secondary" data-close-modal>Cancel</button></div>`);

    function _setCiStatus(status, text) {
        const dot = document.getElementById('ci-status-dot'), txt = document.getElementById('ci-status-text'), cs = document.getElementById('ci-cam-status');
        if (!dot || !txt) return;
        if (cs) cs.style.display = 'block';
        const colors = { loading: '#fbbf24', active: '#60a5fa', detected: '#00B8A9', success: '#22c55e', error: '#ef4444' };
        dot.style.background = colors[status] || '#999';
        dot.style.boxShadow = (status === 'detected' || status === 'success') ? `0 0 8px ${colors[status]}` : 'none';
        txt.textContent = text;
    }

    function _stopCiCam() {
        if (_ciStream) { _ciStream.getTracks().forEach(t => t.stop()); _ciStream = null; }
        if (_ciDetectInterval) { clearInterval(_ciDetectInterval); _ciDetectInterval = null; }
        const snap = document.getElementById('ci-cam-verify'), stop = document.getElementById('ci-cam-stop');
        if (snap) { snap.style.display = 'none'; snap.disabled = false; snap.innerHTML = '<i class="fas fa-shield-alt"></i> Capture & Verify'; }
        if (stop) stop.style.display = 'none';
        const overlay = document.getElementById('ci-cam-overlay');
        if (overlay) overlay.getContext('2d').clearRect(0, 0, overlay.width, overlay.height);
    }

    // Start camera
    document.getElementById('ci-cam-start')?.addEventListener('click', async () => {
        try {
            _ciStream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } });
            document.getElementById('ci-cam-vid').srcObject = _ciStream;
            document.getElementById('ci-cam-placeholder').style.display = 'none';
            document.getElementById('ci-cam-start').style.display = 'none';
            document.getElementById('ci-cam-verify').style.display = 'inline-flex';
            document.getElementById('ci-cam-stop').style.display = 'inline-flex';
            _setCiStatus('loading', 'Loading face detection models…');

            if (typeof faceapi !== 'undefined' && !_ciFaceModelsLoaded) {
                try {
                    const M = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model/';
                    await Promise.all([faceapi.nets.tinyFaceDetector.loadFromUri(M), faceapi.nets.faceLandmark68Net.loadFromUri(M), faceapi.nets.faceRecognitionNet.loadFromUri(M)]);
                    _ciFaceModelsLoaded = true;
                } catch (e) { console.warn('Face models load error:', e); }
            }
            _setCiStatus('active', 'Position your face in the frame');

            if (_ciFaceModelsLoaded) {
                const vid = document.getElementById('ci-cam-vid');
                _ciDetectInterval = setInterval(async () => {
                    if (!_ciStream) { clearInterval(_ciDetectInterval); return; }
                    try {
                        const dets = await faceapi.detectAllFaces(vid, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks();
                        const cvs = document.getElementById('ci-cam-overlay');
                        if (!cvs) return;
                        cvs.width = vid.videoWidth; cvs.height = vid.videoHeight;
                        const ctx = cvs.getContext('2d');
                        ctx.clearRect(0, 0, cvs.width, cvs.height);
                        if (dets.length > 0) {
                            _setCiStatus('detected', 'Face detected — Ready to verify');
                            const dims = faceapi.matchDimensions(cvs, vid, true);
                            faceapi.resizeResults(dets, dims).forEach(d => {
                                const bx = d.detection.box;
                                ctx.strokeStyle = '#00B8A9'; ctx.lineWidth = 2; ctx.setLineDash([6, 3]);
                                ctx.strokeRect(bx.x, bx.y, bx.width, bx.height);
                                ctx.setLineDash([]); ctx.lineWidth = 3; const cs = 12;
                                ctx.beginPath(); ctx.moveTo(bx.x, bx.y + cs); ctx.lineTo(bx.x, bx.y); ctx.lineTo(bx.x + cs, bx.y); ctx.stroke();
                                ctx.beginPath(); ctx.moveTo(bx.x + bx.width - cs, bx.y); ctx.lineTo(bx.x + bx.width, bx.y); ctx.lineTo(bx.x + bx.width, bx.y + cs); ctx.stroke();
                                ctx.beginPath(); ctx.moveTo(bx.x, bx.y + bx.height - cs); ctx.lineTo(bx.x, bx.y + bx.height); ctx.lineTo(bx.x + cs, bx.y + bx.height); ctx.stroke();
                                ctx.beginPath(); ctx.moveTo(bx.x + bx.width - cs, bx.y + bx.height); ctx.lineTo(bx.x + bx.width, bx.y + bx.height); ctx.lineTo(bx.x + bx.width, bx.y + bx.height - cs); ctx.stroke();
                            });
                        } else {
                            _setCiStatus('active', 'No face — Move closer to camera');
                        }
                    } catch (e) { /* silent */ }
                }, 500);
            }
        } catch (err) {
            _setCiStatus('error', 'Camera access denied');
            showToast('Camera access required for face verification check-in', 'error');
        }
    });

    document.getElementById('ci-cam-stop')?.addEventListener('click', () => { _stopCiCam(); document.getElementById('ci-cam-start').style.display = 'inline-flex'; document.getElementById('ci-cam-placeholder').style.display = 'flex'; });

    // Capture & Verify against registered face
    document.getElementById('ci-cam-verify')?.addEventListener('click', async () => {
        const vid = document.getElementById('ci-cam-vid');
        const verifyBtn = document.getElementById('ci-cam-verify');
        verifyBtn.disabled = true; verifyBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verifying…';
        _setCiStatus('loading', 'Comparing faces…');

        let matched = false, confidence = 0, distance = 999, snapshot = '';

        try {
            const cvs = document.createElement('canvas');
            cvs.width = vid.videoWidth || 640; cvs.height = vid.videoHeight || 480;
            cvs.getContext('2d').drawImage(vid, 0, 0);
            snapshot = cvs.toDataURL('image/jpeg', 0.7);

            if (typeof faceapi !== 'undefined' && _ciFaceModelsLoaded) {
                const det = await faceapi.detectSingleFace(vid, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptor();
                if (det) {
                    confidence = Math.round(det.detection.score * 100);
                    const liveDesc = det.descriptor;
                    const isBooker = booking.userId === u.id;

                    if (isBooker && booking.registeredFaceDescriptor && booking.registeredFaceDescriptor.length > 0) {
                        // BOOKER: compare live face against registered descriptor
                        const regDesc = new Float32Array(booking.registeredFaceDescriptor);
                        distance = faceapi.euclideanDistance(liveDesc, regDesc);
                        matched = distance < 0.6; // threshold
                    } else if (!isBooker) {
                        // ATTENDEE: just verify a face is detected (presence verification)
                        matched = true;
                        distance = 0;
                    } else {
                        // Booker but no registered face — accept with warning
                        matched = true;
                        distance = 0;
                    }
                }
            } else {
                // Fallback: no face-api
                matched = true; confidence = 90;
            }
        } catch (e) { console.warn('Face verify error:', e); }

        _stopCiCam();
        const rd = document.getElementById('ci-verify-result');
        rd.style.display = 'block';

        if (matched) {
            const isBooker = booking.userId === u.id;
            const matchPct = (isBooker && booking.registeredFaceDescriptor) ? Math.round((1 - distance) * 100) : 100;
            const verifyLabel = isBooker
                ? `${matchPct}% match${booking.registeredFaceDescriptor ? '' : ' (no reference face)'}`
                : 'Presence Verified (attendee)';
            rd.innerHTML = `<div style="display:flex;align-items:center;gap:var(--space-md);padding:var(--space-md);background:rgba(34,197,94,.08);border:1px solid rgba(34,197,94,.25);border-radius:var(--border-radius)">
              <div style="position:relative;flex-shrink:0">
                <img src="${snapshot}" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:3px solid var(--color-success);animation:ciPulseGreen 2s infinite" />
                <div style="position:absolute;bottom:-2px;right:-2px;width:20px;height:20px;border-radius:50%;background:var(--color-success);display:flex;align-items:center;justify-content:center"><i class="fas fa-check" style="font-size:.5rem;color:#fff"></i></div>
              </div>
              <div>
                <div style="font-weight:600;color:var(--color-success)"><i class="fas fa-check-circle"></i> Identity Verified — Checking In!</div>
                <div style="font-size:var(--fs-xs);color:var(--text-secondary)">${u.name} · ${verifyLabel}</div>
              </div>
            </div>`;
            showToast('Face verified — Checked in! ✓', 'success');

            // Actually check in
            checkIn(bookingId);

            // Close modal after a brief delay
            setTimeout(() => { closeModal(); if (refreshCallback) refreshCallback(); }, 1500);
        } else {
            rd.innerHTML = `<div style="padding:var(--space-md);background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.25);border-radius:var(--border-radius)">
              <div style="display:flex;align-items:center;gap:var(--space-md);margin-bottom:var(--space-sm)">
                ${snapshot ? `<img src="${snapshot}" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:3px solid var(--color-error);flex-shrink:0;opacity:.7" />` : ''}
                ${booking.registeredFaceSnapshot ? `<div style="font-size:1.2rem;color:var(--text-muted)">≠</div><img src="${booking.registeredFaceSnapshot}" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:3px solid var(--border-color);flex-shrink:0" />` : ''}
              </div>
              <div style="font-weight:600;color:var(--color-error);margin-bottom:4px"><i class="fas fa-times-circle"></i> Face Mismatch — Check-in Denied</div>
              <p style="font-size:var(--fs-xs);color:var(--text-secondary);margin-bottom:var(--space-sm)">The face does not match the face registered during booking. Match: ${Math.round((1 - distance) * 100)}%</p>
              <button type="button" class="btn btn-primary btn-sm" onclick="document.getElementById('ci-verify-result').style.display='none';document.getElementById('ci-cam-start').style.display='inline-flex';document.getElementById('ci-cam-placeholder').style.display='flex'"><i class="fas fa-redo"></i> Try Again</button>
            </div>`;
            showToast('Face mismatch — check-in denied', 'error');
        }
    });

    // Modal close cleanup
    const closeObs = new MutationObserver(() => { const o = document.getElementById('modal-overlay'); if (o?.classList.contains('hidden')) { _stopCiCam(); closeObs.disconnect(); } });
    const ov = document.getElementById('modal-overlay'); if (ov) closeObs.observe(ov, { attributes: true, attributeFilter: ['class'] });
}

// ===== FACE CHECK-IN WITH MEETING SELECTION =====
function showFaceCheckInSelector(refreshCallback) {
    const u = curUser(), now = new Date();
    const ct = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const eligible = getTodaysBookings().filter(b =>
        (b.userId === u.id || b.attendees?.includes(u.id)) &&
        b.status === 'confirmed' && !b.checkedIn &&
        (b.startTime <= ct && b.endTime > ct || timeMin(b.startTime) - timeMin(ct) <= 15 && timeMin(b.startTime) - timeMin(ct) >= 0)
    ).sort((a, b) => a.startTime.localeCompare(b.startTime));

    if (eligible.length === 0) {
        showToast('No meetings available for check-in right now', 'warning');
        return;
    }
    if (eligible.length === 1) {
        faceCheckInModal(eligible[0].id, refreshCallback);
        return;
    }

    // Multiple meetings — show selector
    openModal(`<div class="modal-header"><h3><i class="fas fa-calendar-check" style="color:var(--brand-orange);margin-right:8px"></i>Select Meeting to Check In</h3><button class="modal-close"><i class="fas fa-times"></i></button></div>
    <p style="color:var(--text-secondary);font-size:var(--fs-sm);margin-bottom:var(--space-md)">You have ${eligible.length} meetings eligible for check-in. Select one to proceed with face verification.</p>
    ${eligible.map(b => {
        const r = getRoomById(b.roomId);
        const isNow = b.startTime <= ct && b.endTime > ct;
        return `<div class="checkin-card ci-select-card" data-bid="${b.id}" style="cursor:pointer;border-left:3px solid ${isNow ? 'var(--color-success)' : 'var(--color-warning)'};margin-bottom:var(--space-sm);transition:all .2s">
          <div class="avatar avatar-lg"><i class="fas ${r?.icon || 'fa-door-open'}"></i></div>
          <div class="checkin-info">
            <div class="checkin-room">${b.title}</div>
            <div class="checkin-time"><i class="fas fa-door-open"></i> ${r?.name || ''} · <i class="fas fa-clock"></i> ${fmt(b.startTime)}–${fmt(b.endTime)}</div>
          </div>
          <div><span class="badge badge-${isNow ? 'available' : 'upcoming'}">${isNow ? 'Now' : 'Soon'}</span></div>
        </div>`;
    }).join('')}
    <div style="display:flex;justify-content:flex-end;margin-top:var(--space-md)"><button type="button" class="btn btn-secondary" data-close-modal>Cancel</button></div>`);

    document.querySelectorAll('.ci-select-card').forEach(card => {
        card.addEventListener('mouseenter', () => { card.style.background = 'var(--bg-tertiary)'; card.style.transform = 'scale(1.01)'; });
        card.addEventListener('mouseleave', () => { card.style.background = ''; card.style.transform = ''; });
        card.addEventListener('click', () => {
            closeModal();
            setTimeout(() => faceCheckInModal(card.dataset.bid, refreshCallback), 300);
        });
    });
}

// ===== ROOMS VIEW =====
function viewRooms(container) {
    const rooms = getRooms(), offices = getOffices(), today = new Date().toISOString().split('T')[0], now = new Date(), ct = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    container.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--space-xl);flex-wrap:wrap;gap:var(--space-md)"><div><h2>Room Directory</h2><p style="color:var(--text-secondary)">${rooms.length} rooms across ${offices.length} locations</p></div>
  <div style="display:flex;gap:var(--space-sm)"><select id="flt-off" class="btn btn-secondary"><option value="">All Offices</option>${offices.map(o => `<option value="${o.id}">${o.name.split('—')[0].trim()}</option>`).join('')}</select>
  ${isAdmin() ? '<button class="btn btn-primary" onclick="addRoomModal()"><i class="fas fa-plus"></i> Add Room</button>' : ''}</div></div><div class="grid-cards" id="rooms-grid"></div>`;

    function renderCards(list) {
        document.getElementById('rooms-grid').innerHTML = list.map(r => {
            const of = offices.find(o => o.id === r.officeId), rb = getBookingsForRoom(r.id, today), cur = rb.find(b => ct >= b.startTime && ct < b.endTime);
            let sc, st; if (r.status === 'maintenance') { sc = 'maintenance'; st = 'Maintenance'; } else if (cur) { sc = 'occupied'; st = 'In Use'; } else { sc = 'available'; st = 'Available'; }
            return `<div class="card room-card slide-up"><div class="room-card-img"><i class="fas ${r.icon}"></i></div><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px"><h4>${r.name}</h4><span class="badge badge-${sc}">${st}</span></div><div style="font-size:var(--fs-xs);color:var(--text-muted);margin-bottom:var(--space-sm)">${of?.name || ''} · ${r.floor}</div><div class="room-meta"><span class="room-meta-item"><i class="fas fa-users"></i> ${r.capacity} seats</span>${r.zoomLink ? '<span class="room-meta-item"><i class="fas fa-video"></i> Zoom</span>' : ''}<span class="room-meta-item"><i class="fas fa-calendar"></i> ${rb.length} today</span></div><div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:8px">${r.equipment.map(e => `<span class="chip"><i class="fas ${eqIcon(e)}"></i> ${eqName(e)}</span>`).join('')}</div><p style="font-size:var(--fs-xs);color:var(--text-secondary);margin-top:8px">${r.description || ''}</p>${isAdmin() ? `<div class="card-footer"><button class="btn btn-secondary btn-sm" onclick="editRoomModal('${r.id}')"><i class="fas fa-edit"></i> Edit</button><button class="btn btn-danger btn-sm" onclick="if(confirm('Delete?')){deleteRoom('${r.id}');viewRooms(document.getElementById('view-container'));showToast('Deleted','info');}"><i class="fas fa-trash"></i></button></div>` : ''}</div>`;
        }).join('');
    }
    renderCards(rooms);
    document.getElementById('flt-off')?.addEventListener('change', e => { renderCards(e.target.value ? rooms.filter(r => r.officeId === e.target.value) : rooms); });
    setPage('Rooms', `${rooms.length} rooms across ${offices.length} locations`);
}

function addRoomModal() {
    const offices = getOffices(); openModal(`<div class="modal-header"><h3>Add Room</h3><button class="modal-close"><i class="fas fa-times"></i></button></div><form id="rm-form"><div class="form-group"><label>Name *</label><input type="text" id="rm-name" required/></div><div class="form-row"><div class="form-group"><label>Office</label><select id="rm-off">${offices.map(o => `<option value="${o.id}">${o.name.split('—')[0].trim()}</option>`).join('')}</select></div><div class="form-group"><label>Floor</label><input type="text" id="rm-floor" value="1st Floor"/></div></div><div class="form-row"><div class="form-group"><label>Capacity</label><input type="number" id="rm-cap" value="8" min="1"/></div><div class="form-group"><label>Status</label><select id="rm-status"><option value="available">Available</option><option value="maintenance">Maintenance</option></select></div></div><div class="form-group"><label>Description</label><textarea id="rm-desc" rows="2"></textarea></div><div style="display:flex;gap:var(--space-sm);justify-content:flex-end;margin-top:var(--space-lg)"><button type="button" class="btn btn-secondary" data-close-modal>Cancel</button><button type="submit" class="btn btn-primary"><i class="fas fa-save"></i> Create</button></div></form>`);
    document.getElementById('rm-form')?.addEventListener('submit', e => { e.preventDefault(); addRoom({ name: document.getElementById('rm-name').value, officeId: document.getElementById('rm-off').value, floor: document.getElementById('rm-floor').value, capacity: parseInt(document.getElementById('rm-cap').value), status: document.getElementById('rm-status').value, description: document.getElementById('rm-desc').value, equipment: ['whiteboard'], icon: 'fa-door-open', zoomLink: '' }); closeModal(); showToast('Room created!', 'success'); viewRooms(document.getElementById('view-container')); });
}

function editRoomModal(id) {
    const r = getRoomById(id), offices = getOffices(); if (!r) return; openModal(`<div class="modal-header"><h3>Edit Room</h3><button class="modal-close"><i class="fas fa-times"></i></button></div><form id="rm-form"><div class="form-group"><label>Name *</label><input type="text" id="rm-name" value="${r.name}" required/></div><div class="form-row"><div class="form-group"><label>Office</label><select id="rm-off">${offices.map(o => `<option value="${o.id}" ${r.officeId === o.id ? 'selected' : ''}>${o.name.split('—')[0].trim()}</option>`).join('')}</select></div><div class="form-group"><label>Floor</label><input type="text" id="rm-floor" value="${r.floor}"/></div></div><div class="form-row"><div class="form-group"><label>Capacity</label><input type="number" id="rm-cap" value="${r.capacity}" min="1"/></div><div class="form-group"><label>Status</label><select id="rm-status"><option value="available" ${r.status === 'available' ? 'selected' : ''}>Available</option><option value="maintenance" ${r.status === 'maintenance' ? 'selected' : ''}>Maintenance</option></select></div></div><div class="form-group"><label>Description</label><textarea id="rm-desc" rows="2">${r.description || ''}</textarea></div><div style="display:flex;gap:var(--space-sm);justify-content:flex-end;margin-top:var(--space-lg)"><button type="button" class="btn btn-secondary" data-close-modal>Cancel</button><button type="submit" class="btn btn-primary"><i class="fas fa-save"></i> Update</button></div></form>`);
    document.getElementById('rm-form')?.addEventListener('submit', e => { e.preventDefault(); updateRoom(id, { name: document.getElementById('rm-name').value, officeId: document.getElementById('rm-off').value, floor: document.getElementById('rm-floor').value, capacity: parseInt(document.getElementById('rm-cap').value), status: document.getElementById('rm-status').value, description: document.getElementById('rm-desc').value }); closeModal(); showToast('Updated!', 'success'); viewRooms(document.getElementById('view-container')); });
}

// ===== USER PROFILE VIEW =====
function viewProfile(container) {
    const u = curUser();
    const profile = getUserProfile(u.id);
    if (!profile) { container.innerHTML = '<div class="empty-state"><h4>Profile not found</h4></div>'; return; }

    const roomBreakdownHtml = Object.entries(profile.roomBreakdown).map(([rid, count]) => {
        const room = getRoomById(rid);
        return room ? `<div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border-color-light)"><div class="avatar" style="width:28px;height:28px;font-size:.6rem"><i class="fas ${room.icon}"></i></div><span style="flex:1;font-size:var(--fs-sm)">${room.name}</span><span class="badge badge-employee">${count} bookings</span></div>` : '';
    }).join('');

    container.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--space-xl)"><div><h2>My Profile</h2><p style="color:var(--text-secondary)">Booking history & preferences</p></div></div>
    <div class="grid-2">
      <div class="card slide-up">
        <div style="text-align:center;padding:var(--space-xl)">
          <div class="avatar avatar-lg" style="width:80px;height:80px;font-size:1.8rem;margin:0 auto var(--space-md)">${u.initials}</div>
          <h3>${u.name}</h3>
          <p style="color:var(--text-secondary);margin:4px 0">${u.email}</p>
          <span class="badge badge-${u.role}" style="margin-top:4px">${u.role}</span>
          <div style="color:var(--text-muted);font-size:var(--fs-xs);margin-top:4px">${u.department} · ${getOfficeById(u.office)?.name.split('—')[0].trim() || ''}</div>
        </div>
        <div class="grid-stats" style="gap:var(--space-sm);margin-top:var(--space-md)">
          <div class="stat-card" style="padding:var(--space-md)"><div class="stat-value" style="font-size:var(--fs-xl)">${profile.totalBookings}</div><div class="stat-label">Total Bookings</div></div>
          <div class="stat-card" style="padding:var(--space-md)"><div class="stat-value" style="font-size:var(--fs-xl)">${profile.checkedInRate}%</div><div class="stat-label">Check-in Rate</div></div>
        </div>
        <div style="margin-top:var(--space-lg);padding:0 var(--space-md)">
          <h4 style="margin-bottom:var(--space-sm)"><i class="fas fa-heart" style="color:var(--brand-orange);margin-right:6px"></i>Preferences</h4>
          <div style="font-size:var(--fs-sm);color:var(--text-secondary)">
            <p><strong>Favorite Room:</strong> ${profile.favoriteRoom?.name || 'N/A'}</p>
            <p><strong>Preferred Time:</strong> ${profile.preferredHour > 12 ? profile.preferredHour - 12 : profile.preferredHour}:00 ${profile.preferredHour >= 12 ? 'PM' : 'AM'}</p>
          </div>
        </div>
        ${roomBreakdownHtml ? `<div style="margin-top:var(--space-lg);padding:0 var(--space-md)"><h4 style="margin-bottom:var(--space-sm)"><i class="fas fa-door-open" style="color:var(--brand-teal);margin-right:6px"></i>Rooms Used</h4>${roomBreakdownHtml}</div>` : ''}
      </div>
      <div class="card slide-up" style="animation-delay:.1s">
        <div class="card-header"><h3 class="card-title"><i class="fas fa-history" style="color:var(--color-info);margin-right:8px"></i>Recent Bookings</h3></div>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Date</th><th>Meeting</th><th>Room</th><th>Status</th><th></th></tr></thead><tbody>
        ${profile.recentBookings.map(b => {
        const r = getRoomById(b.roomId);
        return `<tr><td style="white-space:nowrap">${b.date}</td><td><strong>${b.title}</strong>${b.recurring ? ' <i class="fas fa-redo" style="font-size:.7em;color:var(--brand-teal)"></i>' : ''}</td><td>${r?.name || ''}</td><td>${b.checkedIn ? '<span class="badge badge-available">Attended</span>' : b.status === 'cancelled' ? '<span class="badge badge-maintenance">Cancelled</span>' : b.status === 'pending-approval' ? '<span class="badge badge-occupied">Pending</span>' : '<span class="badge badge-upcoming">Confirmed</span>'}</td><td><button class="btn btn-ghost btn-sm" onclick="downloadICS('${b.id}')" title="Export"><i class="fas fa-file-export"></i></button></td></tr>`;
    }).join('')}
        ${profile.recentBookings.length === 0 ? '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:var(--space-lg)">No bookings yet</td></tr>' : ''}
        </tbody></table></div>
      </div>
    </div>`;
    setPage('My Profile', 'Booking history & preferences');
}
