// ===== DATA STORE — localStorage persistence + event system =====
import { getSeedData } from './seed.js';

const STORAGE_KEY = 'orientbell_crm_data_v2';
let _data = null;
const _listeners = new Map();

function init() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        try {
            _data = JSON.parse(saved);
            // Ensure all collections exist
            const seed = getSeedData();
            for (const key of Object.keys(seed)) {
                if (!_data[key]) _data[key] = seed[key];
            }
        } catch {
            _data = getSeedData();
        }
    } else {
        _data = getSeedData();
    }
    _save();
}

function _save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(_data));
    // Dispatch storage event for cross-tab sync
    window.dispatchEvent(new CustomEvent('crm-data-updated', { detail: { key: STORAGE_KEY } }));
}

function _emit(event, payload) {
    const handlers = _listeners.get(event) || [];
    handlers.forEach(fn => fn(payload));
}

// Event system
export function on(event, handler) {
    if (!_listeners.has(event)) _listeners.set(event, []);
    _listeners.get(event).push(handler);
    return () => off(event, handler);
}

export function off(event, handler) {
    const handlers = _listeners.get(event) || [];
    _listeners.set(event, handlers.filter(h => h !== handler));
}

// ===== CROSS-TAB SYNC =====
export function initCrossTabSync() {
    window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY && e.newValue) {
            try {
                _data = JSON.parse(e.newValue);
                _emit('data:synced', null);
            } catch { /* ignore */ }
        }
    });
}

// ===== USERS =====
export function getUsers() { return _data.users; }
export function getUserById(id) { return _data.users.find(u => u.id === id); }
export function getUsersByRole(role) { return _data.users.filter(u => u.role === role); }
export function updateUser(id, updates) {
    const idx = _data.users.findIndex(u => u.id === id);
    if (idx === -1) return null;
    _data.users[idx] = { ..._data.users[idx], ...updates };
    _save();
    _emit('users:updated', _data.users[idx]);
    return _data.users[idx];
}

// ===== OFFICES =====
export function getOffices() { return _data.offices; }
export function getOfficeById(id) { return _data.offices.find(o => o.id === id); }

// ===== ROOMS =====
export function getRooms() { return _data.rooms; }
export function getRoomById(id) { return _data.rooms.find(r => r.id === id); }
export function getRoomsByOffice(officeId) { return _data.rooms.filter(r => r.officeId === officeId); }

export function addRoom(room) {
    room.id = 'r' + Date.now();
    _data.rooms.push(room);
    _save();
    _emit('rooms:added', room);
    return room;
}

export function updateRoom(id, updates) {
    const idx = _data.rooms.findIndex(r => r.id === id);
    if (idx === -1) return null;
    _data.rooms[idx] = { ..._data.rooms[idx], ...updates };
    _save();
    _emit('rooms:updated', _data.rooms[idx]);
    return _data.rooms[idx];
}

export function deleteRoom(id) {
    _data.rooms = _data.rooms.filter(r => r.id !== id);
    _save();
    _emit('rooms:deleted', id);
}

// ===== BOOKINGS =====
export function getBookings() { return _data.bookings; }
export function getBookingById(id) { return _data.bookings.find(b => b.id === id); }

export function getBookingsForRoom(roomId, date) {
    return _data.bookings.filter(b => b.roomId === roomId && b.date === date && b.status !== 'cancelled');
}

export function getBookingsForDate(date) {
    return _data.bookings.filter(b => b.date === date && b.status !== 'cancelled');
}

export function getBookingsForUser(userId) {
    return _data.bookings.filter(b => (b.userId === userId || b.attendees?.includes(userId)) && b.status !== 'cancelled');
}

export function getTodaysBookings() {
    const today = new Date().toISOString().split('T')[0];
    return getBookingsForDate(today);
}

export function checkAvailability(roomId, date, startTime, endTime, excludeBookingId = null) {
    const roomBookings = getBookingsForRoom(roomId, date);
    return !roomBookings.some(b => {
        if (b.id === excludeBookingId) return false;
        return !(endTime <= b.startTime || startTime >= b.endTime);
    });
}

export function getAvailableRooms(date, startTime, endTime, filters = {}) {
    return _data.rooms.filter(room => {
        if (room.status === 'maintenance') return false;
        if (filters.officeId && room.officeId !== filters.officeId) return false;
        if (filters.minCapacity && room.capacity < filters.minCapacity) return false;
        if (filters.equipment?.length) {
            if (!filters.equipment.every(eq => room.equipment.includes(eq))) return false;
        }
        return checkAvailability(room.id, date, startTime, endTime);
    });
}

export function addBooking(booking) {
    booking.id = 'b' + Date.now();
    // If approval is required, set status to pending
    const settings = getSettings();
    booking.status = settings.requireApproval ? 'pending' : (booking.status || 'confirmed');
    booking.checkedIn = false;
    booking.checkedOut = false;
    booking.checkedInAt = null;
    booking.checkedOutAt = null;
    _data.bookings.push(booking);
    _save();
    _emit('bookings:added', booking);

    const notifType = settings.requireApproval ? 'approval' : 'booking';
    const notifTitle = settings.requireApproval ? 'Booking Pending Approval' : 'Booking Confirmed';

    addNotification({
        userId: booking.userId,
        type: notifType,
        title: notifTitle,
        message: `${booking.title} — ${getRoomById(booking.roomId)?.name} at ${booking.startTime}`,
        time: new Date().toISOString(),
        read: false,
    });

    // Simulate email notification
    if (settings.emailNotifications) {
        addNotification({
            userId: booking.userId,
            type: 'email',
            title: 'Email Sent',
            message: `Booking confirmation email sent for "${booking.title}"`,
            time: new Date().toISOString(),
            read: false,
        });
    }

    return booking;
}

// ===== RECURRING BOOKINGS =====
export function addRecurringBookings(baseBooking, pattern, occurrences = 8) {
    const createdBookings = [];
    const baseDate = new Date(baseBooking.date + 'T00:00:00');

    for (let i = 0; i < occurrences; i++) {
        const bookingDate = new Date(baseDate);

        switch (pattern) {
            case 'daily':
                bookingDate.setDate(bookingDate.getDate() + i);
                break;
            case 'weekly':
                bookingDate.setDate(bookingDate.getDate() + (i * 7));
                break;
            case 'biweekly':
                bookingDate.setDate(bookingDate.getDate() + (i * 14));
                break;
            case 'monthly':
                bookingDate.setMonth(bookingDate.getMonth() + i);
                break;
        }

        const dateStr = bookingDate.toISOString().split('T')[0];

        // Skip weekends
        const day = bookingDate.getDay();
        if (day === 0 || day === 6) continue;

        // Check availability
        if (!checkAvailability(baseBooking.roomId, dateStr, baseBooking.startTime, baseBooking.endTime)) {
            continue; // Skip conflicting dates
        }

        const booking = {
            ...baseBooking,
            date: dateStr,
            recurringGroupId: baseBooking.recurringGroupId || ('rg' + Date.now()),
            recurringPattern: pattern,
        };

        const created = addBooking(booking);
        createdBookings.push(created);
    }

    return createdBookings;
}

// ===== APPROVAL WORKFLOW =====
export function getBookingsPendingApproval() {
    return _data.bookings.filter(b => b.status === 'pending');
}

export function approveBooking(id) {
    const booking = updateBooking(id, { status: 'confirmed', approvedAt: new Date().toISOString() });
    if (booking) {
        addNotification({
            userId: booking.userId,
            type: 'booking',
            title: 'Booking Approved',
            message: `"${booking.title}" has been approved — ${getRoomById(booking.roomId)?.name}`,
            time: new Date().toISOString(),
            read: false,
        });
    }
    return booking;
}

export function rejectBooking(id, reason = '') {
    const booking = updateBooking(id, { status: 'rejected', rejectedAt: new Date().toISOString(), rejectionReason: reason });
    if (booking) {
        addNotification({
            userId: booking.userId,
            type: 'release',
            title: 'Booking Rejected',
            message: `"${booking.title}" was rejected${reason ? ': ' + reason : ''}`,
            time: new Date().toISOString(),
            read: false,
        });
    }
    return booking;
}

export function updateBooking(id, updates) {
    const idx = _data.bookings.findIndex(b => b.id === id);
    if (idx === -1) return null;
    _data.bookings[idx] = { ..._data.bookings[idx], ...updates };
    _save();
    _emit('bookings:updated', _data.bookings[idx]);
    return _data.bookings[idx];
}

export function cancelBooking(id) {
    return updateBooking(id, { status: 'cancelled' });
}

// ===== CHECK-IN / CHECK-OUT =====
export function checkIn(bookingId) {
    return updateBooking(bookingId, {
        checkedIn: true,
        checkedInAt: new Date().toISOString(),
    });
}

export function checkOut(bookingId) {
    const booking = updateBooking(bookingId, {
        checkedOut: true,
        checkedOutAt: new Date().toISOString(),
        status: 'completed',
    });
    if (booking) {
        addNotification({
            userId: booking.userId,
            type: 'checkin',
            title: 'Checked Out',
            message: `Checked out of "${booking.title}" — ${getRoomById(booking.roomId)?.name}`,
            time: new Date().toISOString(),
            read: false,
        });
    }
    return booking;
}

// Auto-release: cancel bookings with no check-in after N minutes
export function autoRelease() {
    const minutes = _data.settings.autoReleaseMinutes || 15;
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const bookings = getBookingsForDate(today);

    bookings.forEach(b => {
        if (b.status === 'confirmed' && !b.checkedIn) {
            const [h, m] = b.startTime.split(':').map(Number);
            const startDate = new Date(now);
            startDate.setHours(h, m, 0, 0);
            const diff = (now - startDate) / 60000;
            if (diff > minutes) {
                updateBooking(b.id, { status: 'auto-released' });
                addNotification({
                    userId: b.userId,
                    type: 'release',
                    title: 'Room Auto-Released',
                    message: `${b.title} was released due to no check-in after ${minutes} minutes`,
                    time: now.toISOString(),
                    read: false,
                });
            }
        }
    });
}

// ===== REMINDERS =====
export function checkReminders() {
    const settings = getSettings();
    const reminderMins = settings.reminderMinutesBefore || 15;
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const bookings = getBookingsForDate(today);

    bookings.forEach(b => {
        if (b.status !== 'confirmed' || b.checkedIn) return;
        if (b._reminderSent) return;

        const [h, m] = b.startTime.split(':').map(Number);
        const startMinutes = h * 60 + m;
        const diff = startMinutes - currentMinutes;

        if (diff > 0 && diff <= reminderMins) {
            // Mark reminder as sent on this booking
            updateBooking(b.id, { _reminderSent: true });
            addNotification({
                userId: b.userId,
                type: 'reminder',
                title: 'Meeting Starting Soon',
                message: `"${b.title}" starts in ${diff} minute${diff !== 1 ? 's' : ''} — ${getRoomById(b.roomId)?.name}`,
                time: now.toISOString(),
                read: false,
            });

            // Also notify attendees
            (b.attendees || []).forEach(uid => {
                if (uid !== b.userId) {
                    addNotification({
                        userId: uid,
                        type: 'reminder',
                        title: 'Meeting Starting Soon',
                        message: `"${b.title}" starts in ${diff} minute${diff !== 1 ? 's' : ''}`,
                        time: now.toISOString(),
                        read: false,
                    });
                }
            });
        }
    });
}

// ===== VISITORS =====
export function getVisitors() { return _data.visitors || []; }
export function getVisitorById(id) { return (_data.visitors || []).find(v => v.id === id); }

export function getTodaysVisitors() {
    const today = new Date().toISOString().split('T')[0];
    return (_data.visitors || []).filter(v => v.date === today);
}

export function addVisitor(visitor) {
    visitor.id = 'v' + Date.now();
    visitor.date = visitor.date || new Date().toISOString().split('T')[0];
    visitor.status = 'expected';
    visitor.checkInTime = null;
    visitor.checkOutTime = null;
    if (!_data.visitors) _data.visitors = [];
    _data.visitors.push(visitor);
    _save();
    _emit('visitors:added', visitor);
    return visitor;
}

export function visitorCheckIn(id) {
    const idx = (_data.visitors || []).findIndex(v => v.id === id);
    if (idx === -1) return null;
    _data.visitors[idx] = {
        ..._data.visitors[idx],
        status: 'checked-in',
        checkInTime: new Date().toISOString(),
    };
    _save();
    _emit('visitors:updated', _data.visitors[idx]);
    return _data.visitors[idx];
}

export function visitorCheckOut(id) {
    const idx = (_data.visitors || []).findIndex(v => v.id === id);
    if (idx === -1) return null;
    _data.visitors[idx] = {
        ..._data.visitors[idx],
        status: 'checked-out',
        checkOutTime: new Date().toISOString(),
    };
    _save();
    _emit('visitors:updated', _data.visitors[idx]);
    return _data.visitors[idx];
}

export function deleteVisitor(id) {
    _data.visitors = (_data.visitors || []).filter(v => v.id !== id);
    _save();
    _emit('visitors:deleted', id);
}

// ===== NOTIFICATIONS =====
export function getNotifications(userId) {
    return (_data.notifications || []).filter(n => n.userId === userId).sort((a, b) => new Date(b.time) - new Date(a.time));
}

export function getUnreadCount(userId) {
    return getNotifications(userId).filter(n => !n.read).length;
}

export function addNotification(notif) {
    notif.id = 'n' + Date.now() + Math.random().toString(36).substr(2, 4);
    if (!_data.notifications) _data.notifications = [];
    _data.notifications.push(notif);
    _save();
    _emit('notifications:added', notif);
    return notif;
}

export function markNotifRead(id) {
    const notif = (_data.notifications || []).find(n => n.id === id);
    if (notif) {
        notif.read = true;
        _save();
        _emit('notifications:updated', notif);
    }
}

export function markAllNotifsRead(userId) {
    (_data.notifications || []).forEach(n => {
        if (n.userId === userId) n.read = true;
    });
    _save();
    _emit('notifications:updated', null);
}

// ===== SETTINGS =====
export function getSettings() { return _data.settings; }
export function updateSettings(updates) {
    _data.settings = { ..._data.settings, ...updates };
    _save();
    _emit('settings:updated', _data.settings);
    return _data.settings;
}

// ===== ANALYTICS =====
export function getAnalytics(dateRange = 7) {
    const now = new Date();
    const start = new Date(now);
    start.setDate(start.getDate() - dateRange);
    const startStr = start.toISOString().split('T')[0];

    const allBookings = _data.bookings.filter(b => b.date >= startStr && b.status !== 'cancelled' && b.status !== 'rejected');
    const completed = allBookings.filter(b => b.status === 'completed' || b.checkedIn);

    // Room utilization
    const roomUsage = {};
    _data.rooms.forEach(r => { roomUsage[r.id] = { name: r.name, count: 0, totalMinutes: 0 }; });
    allBookings.forEach(b => {
        if (roomUsage[b.roomId]) {
            roomUsage[b.roomId].count++;
            const [sh, sm] = b.startTime.split(':').map(Number);
            const [eh, em] = b.endTime.split(':').map(Number);
            roomUsage[b.roomId].totalMinutes += (eh * 60 + em) - (sh * 60 + sm);
        }
    });

    // Daily booking count
    const dailyCounts = {};
    for (let d = new Date(start); d <= now; d.setDate(d.getDate() + 1)) {
        const key = d.toISOString().split('T')[0];
        dailyCounts[key] = allBookings.filter(b => b.date === key).length;
    }

    // Peak hours
    const hourCounts = Array(24).fill(0);
    allBookings.forEach(b => {
        const h = parseInt(b.startTime.split(':')[0]);
        hourCounts[h]++;
    });

    // Department breakdown
    const deptCounts = {};
    allBookings.forEach(b => {
        const user = getUserById(b.userId);
        const dept = user?.department || 'Unknown';
        deptCounts[dept] = (deptCounts[dept] || 0) + 1;
    });

    // User frequency for employee behavior analytics
    const userFrequency = {};
    allBookings.forEach(b => {
        if (!userFrequency[b.userId]) {
            const user = getUserById(b.userId);
            userFrequency[b.userId] = { name: user?.name || 'Unknown', department: user?.department || 'Unknown', count: 0, totalMinutes: 0, rooms: new Set() };
        }
        userFrequency[b.userId].count++;
        userFrequency[b.userId].rooms.add(b.roomId);
        const [sh, sm] = b.startTime.split(':').map(Number);
        const [eh, em] = b.endTime.split(':').map(Number);
        userFrequency[b.userId].totalMinutes += (eh * 60 + em) - (sh * 60 + sm);
    });

    // Convert Sets to counts for serialization
    const userStats = Object.entries(userFrequency).map(([id, data]) => ({
        userId: id,
        name: data.name,
        department: data.department,
        bookingCount: data.count,
        totalMinutes: data.totalMinutes,
        uniqueRooms: data.rooms.size,
        avgDuration: Math.round(data.totalMinutes / Math.max(data.count, 1)),
    })).sort((a, b) => b.bookingCount - a.bookingCount);

    const totalBookings = allBookings.length;
    const checkedInCount = completed.length;
    const avgAttendees = allBookings.reduce((sum, b) => sum + (b.attendees?.length || 1), 0) / Math.max(totalBookings, 1);
    const avgDuration = allBookings.reduce((sum, b) => {
        const [sh, sm] = b.startTime.split(':').map(Number);
        const [eh, em] = b.endTime.split(':').map(Number);
        return sum + ((eh * 60 + em) - (sh * 60 + sm));
    }, 0) / Math.max(totalBookings, 1);

    return {
        totalBookings,
        checkedInRate: totalBookings > 0 ? Math.round((checkedInCount / totalBookings) * 100) : 0,
        avgAttendees: Math.round(avgAttendees * 10) / 10,
        avgDuration: Math.round(avgDuration),
        roomUsage,
        dailyCounts,
        hourCounts,
        deptCounts,
        userStats,
        topRooms: Object.values(roomUsage).sort((a, b) => b.count - a.count).slice(0, 5),
    };
}

// ===== CALENDAR EXPORT (.ics) =====
export function generateICS(booking) {
    const room = getRoomById(booking.roomId);
    const dtStart = booking.date.replace(/-/g, '') + 'T' + booking.startTime.replace(':', '') + '00';
    const dtEnd = booking.date.replace(/-/g, '') + 'T' + booking.endTime.replace(':', '') + '00';
    const now = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

    return [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Orientbell//CRM//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `DTSTAMP:${now}`,
        `UID:${booking.id}@orientbell-crm`,
        `SUMMARY:${booking.title}`,
        `LOCATION:${room?.name || 'Meeting Room'}`,
        `DESCRIPTION:${booking.notes || booking.title}`,
        'STATUS:CONFIRMED',
        'BEGIN:VALARM',
        'TRIGGER:-PT15M',
        'ACTION:DISPLAY',
        'DESCRIPTION:Meeting starts in 15 minutes',
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR',
    ].join('\r\n');
}

export function downloadICS(booking) {
    const ics = generateICS(booking);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${booking.title.replace(/[^a-zA-Z0-9]/g, '_')}.ics`;
    a.click();
    URL.revokeObjectURL(url);
}

export function getGoogleCalendarUrl(booking) {
    const room = getRoomById(booking.roomId);
    const dtStart = booking.date.replace(/-/g, '') + 'T' + booking.startTime.replace(':', '') + '00';
    const dtEnd = booking.date.replace(/-/g, '') + 'T' + booking.endTime.replace(':', '') + '00';
    const params = new URLSearchParams({
        action: 'TEMPLATE',
        text: booking.title,
        dates: `${dtStart}/${dtEnd}`,
        details: booking.notes || '',
        location: room?.name || '',
    });
    return `https://www.google.com/calendar/render?${params.toString()}`;
}

// ===== FULL DATA EXPORT (BI-ready) =====
export function exportFullCSV() {
    const bookings = _data.bookings;
    const rows = ['Booking ID,Title,Date,Start Time,End Time,Room,Office,Status,Organizer,Department,Attendees,Duration (min),Checked In,Check-in Time,Checked Out,Check-out Time,Recurring,Created'];

    bookings.forEach(b => {
        const room = getRoomById(b.roomId);
        const office = room ? getOfficeById(room.officeId) : null;
        const user = getUserById(b.userId);
        const [sh, sm] = b.startTime.split(':').map(Number);
        const [eh, em] = b.endTime.split(':').map(Number);
        const duration = (eh * 60 + em) - (sh * 60 + sm);

        rows.push([
            b.id,
            `"${b.title}"`,
            b.date,
            b.startTime,
            b.endTime,
            `"${room?.name || ''}"`,
            `"${office?.name || ''}"`,
            b.status,
            `"${user?.name || ''}"`,
            `"${user?.department || ''}"`,
            b.attendees?.length || 1,
            duration,
            b.checkedIn ? 'Yes' : 'No',
            b.checkedInAt || '',
            b.checkedOut ? 'Yes' : 'No',
            b.checkedOutAt || '',
            b.recurring ? b.recurringPattern : 'No',
            b.createdAt || '',
        ].join(','));
    });

    return rows.join('\n');
}

// ===== RESET =====
export function resetData() {
    _data = getSeedData();
    _save();
    _emit('data:reset', null);
}

// Initialize on import
init();
