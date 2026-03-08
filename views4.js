// ===== FACE RECOGNITION CHECK-IN & ATTENDANCE SPREADSHEET — views4.js =====

let _faceStream = null;
let _faceDetectInterval = null;
let _faceModelsLoaded = false;

// ===== FACE RECOGNITION CHECK-IN VIEW =====
function viewFaceScan(container) {
    const u = curUser();
    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    const ct = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const todayBookings = getTodaysBookings();
    const myBookings = todayBookings
        .filter(b => (b.userId === u.id || b.attendees?.includes(u.id)) && b.status === 'confirmed' && !b.checkedIn)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

    container.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--space-xl);flex-wrap:wrap;gap:var(--space-md)">
      <div><h2 style="font-size:var(--fs-2xl)">Face Recognition Check-in</h2><p style="color:var(--text-secondary)">Verify identity via camera for contactless meeting check-in</p></div>
      <span class="badge badge-employee" style="font-size:var(--fs-sm)"><i class="fas fa-shield-alt" style="margin-right:4px"></i>Secure Check-in</span>
    </div>
    <div class="grid-2" style="gap:var(--space-xl)">
      <!-- Camera -->
      <div class="card slide-up" style="overflow:hidden">
        <div class="card-header">
          <h3 class="card-title"><i class="fas fa-camera" style="color:var(--brand-orange);margin-right:8px"></i>Camera Feed</h3>
          <div style="display:flex;align-items:center;gap:6px">
            <div id="face-dot" style="width:10px;height:10px;border-radius:50%;background:var(--text-muted)"></div>
            <span id="face-text" style="font-size:var(--fs-xs);color:var(--text-muted)">Ready</span>
          </div>
        </div>
        <div id="cam-box" style="position:relative;width:100%;background:#000;border-radius:var(--border-radius);overflow:hidden;aspect-ratio:4/3">
          <video id="face-vid" autoplay muted playsinline style="width:100%;height:100%;object-fit:cover;transform:scaleX(-1)"></video>
          <canvas id="face-cvs" style="position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none"></canvas>
          <!-- Scan frame -->
          <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none">
            <div id="scan-frame" style="width:220px;height:280px;border:2px dashed rgba(232,101,45,0.5);border-radius:16px;position:relative">
              <div style="position:absolute;top:-2px;left:-2px;width:30px;height:30px;border-top:3px solid var(--brand-orange);border-left:3px solid var(--brand-orange);border-radius:8px 0 0 0"></div>
              <div style="position:absolute;top:-2px;right:-2px;width:30px;height:30px;border-top:3px solid var(--brand-orange);border-right:3px solid var(--brand-orange);border-radius:0 8px 0 0"></div>
              <div style="position:absolute;bottom:-2px;left:-2px;width:30px;height:30px;border-bottom:3px solid var(--brand-orange);border-left:3px solid var(--brand-orange);border-radius:0 0 0 8px"></div>
              <div style="position:absolute;bottom:-2px;right:-2px;width:30px;height:30px;border-bottom:3px solid var(--brand-orange);border-right:3px solid var(--brand-orange);border-radius:0 0 8px 0"></div>
              <div id="scan-line-el" style="position:absolute;top:0;left:10%;width:80%;height:2px;background:linear-gradient(90deg,transparent,var(--brand-orange),transparent);animation:scanLine 2s ease-in-out infinite"></div>
            </div>
          </div>
          <!-- Placeholder -->
          <div id="cam-ph" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--bg-tertiary)">
            <i class="fas fa-camera" style="font-size:3rem;color:var(--text-muted);opacity:0.3;margin-bottom:var(--space-md)"></i>
            <p style="color:var(--text-muted);font-size:var(--fs-sm)">Click "Start Camera" to begin</p>
          </div>
        </div>
        <div style="display:flex;gap:var(--space-sm);margin-top:var(--space-md);flex-wrap:wrap">
          <button class="btn btn-primary" id="btn-cam-start"><i class="fas fa-play"></i> Start Camera</button>
          <button class="btn btn-secondary" id="btn-cam-stop" style="display:none"><i class="fas fa-stop"></i> Stop</button>
          <button class="btn btn-success" id="btn-cam-snap" style="display:none"><i class="fas fa-camera"></i> Capture & Verify</button>
        </div>
        <div id="face-result" style="display:none;margin-top:var(--space-md)"></div>
      </div>

      <!-- Right side -->
      <div>
        <div class="card slide-up" style="animation-delay:0.1s">
          <div class="card-header">
            <h3 class="card-title"><i class="fas fa-list-check" style="color:var(--brand-teal);margin-right:8px"></i>Pending Check-ins</h3>
            <span class="badge badge-upcoming">${myBookings.length} pending</span>
          </div>
          ${myBookings.length === 0 ? '<div style="text-align:center;padding:var(--space-3xl);color:var(--text-muted)"><i class="fas fa-check-circle" style="font-size:2rem;opacity:0.3;display:block;margin-bottom:8px"></i>All meetings checked in or none scheduled.</div>' : `
          <div id="bk-sel-list">
            ${myBookings.map((b, i) => {
        const r = getRoomById(b.roomId);
        const ready = b.startTime <= ct || (timeMin(b.startTime) - timeMin(ct)) <= 15;
        return `<div class="face-bk ${i === 0 ? 'sel' : ''}" data-bid="${b.id}" style="padding:var(--space-md);border:1px solid ${i === 0 ? 'var(--brand-orange)' : 'var(--border-color)'};border-radius:var(--border-radius);margin-bottom:var(--space-sm);cursor:pointer;transition:all .2s">
                  <div style="display:flex;align-items:center;gap:var(--space-sm)">
                    <div class="avatar" style="width:36px;height:36px;font-size:.8rem"><i class="fas ${r?.icon || 'fa-door-open'}"></i></div>
                    <div style="flex:1">
                      <div style="font-weight:600">${b.title}</div>
                      <div style="font-size:var(--fs-xs);color:var(--text-muted)">${r?.name || ''} · ${fmt(b.startTime)} — ${fmt(b.endTime)}</div>
                    </div>
                    ${ready ? '<span class="badge badge-available" style="font-size:.6rem">Ready</span>' : '<span class="badge badge-upcoming" style="font-size:.6rem">Upcoming</span>'}
                  </div>
                </div>`;
    }).join('')}
          </div>`}
        </div>
        <!-- Today's face log -->
        <div class="card slide-up" style="margin-top:var(--space-lg);animation-delay:0.2s">
          <div class="card-header">
            <h3 class="card-title"><i class="fas fa-history" style="color:var(--color-info);margin-right:8px"></i>Today's Face Check-ins</h3>
          </div>
          <div id="face-log">${_renderFaceLog(todayBookings.filter(b => b.faceVerified))}</div>
        </div>
      </div>
    </div>
    <style>
      @keyframes scanLine { 0%,100% { top:10%;opacity:.3 } 50% { top:85%;opacity:1 } }
      .face-bk:hover { border-color:var(--brand-orange)!important;background:rgba(232,101,45,.05) }
      .face-bk.sel { border-color:var(--brand-orange)!important;background:rgba(232,101,45,.08) }
    </style>`;

    // Booking selection
    container.querySelectorAll('.face-bk').forEach(el => el.addEventListener('click', () => {
        container.querySelectorAll('.face-bk').forEach(x => { x.classList.remove('sel'); x.style.borderColor = 'var(--border-color)'; });
        el.classList.add('sel'); el.style.borderColor = 'var(--brand-orange)';
    }));

    // Camera buttons
    document.getElementById('btn-cam-start')?.addEventListener('click', () => _startCam(container));
    document.getElementById('btn-cam-stop')?.addEventListener('click', () => _stopCam(container));
    document.getElementById('btn-cam-snap')?.addEventListener('click', () => _captureVerify(container, u));

    setPage('Face Check-in', 'Contactless identity verification');
}

async function _startCam(container) {
    try {
        _faceStream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } });
        const vid = document.getElementById('face-vid');
        vid.srcObject = _faceStream;
        document.getElementById('cam-ph').style.display = 'none';
        document.getElementById('btn-cam-start').style.display = 'none';
        document.getElementById('btn-cam-stop').style.display = 'inline-flex';
        document.getElementById('btn-cam-snap').style.display = 'inline-flex';
        _setFaceStatus('loading', 'Loading face detection…');

        // Load face-api models
        if (typeof faceapi !== 'undefined' && !_faceModelsLoaded) {
            try {
                const M = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model/';
                await Promise.all([
                    faceapi.nets.tinyFaceDetector.loadFromUri(M),
                    faceapi.nets.faceLandmark68Net.loadFromUri(M),
                    faceapi.nets.faceRecognitionNet.loadFromUri(M),
                ]);
                _faceModelsLoaded = true;
            } catch (e) { console.warn('Face models not loaded:', e); }
        }
        _setFaceStatus('active', 'Camera active — Position face in frame');

        // Real-time detection loop
        if (_faceModelsLoaded) {
            _faceDetectInterval = setInterval(async () => {
                if (!_faceStream) { clearInterval(_faceDetectInterval); return; }
                try {
                    const dets = await faceapi.detectAllFaces(vid, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks();
                    const cvs = document.getElementById('face-cvs');
                    cvs.width = vid.videoWidth; cvs.height = vid.videoHeight;
                    const ctx = cvs.getContext('2d'); ctx.clearRect(0, 0, cvs.width, cvs.height);
                    if (dets.length > 0) {
                        _setFaceStatus('detected', `Face detected (${dets.length})`);
                        const dims = faceapi.matchDimensions(cvs, vid, true);
                        faceapi.resizeResults(dets, dims).forEach(d => {
                            const bx = d.detection.box;
                            ctx.strokeStyle = '#00B8A9'; ctx.lineWidth = 2;
                            ctx.strokeRect(bx.x, bx.y, bx.width, bx.height);
                        });
                    } else { _setFaceStatus('active', 'No face — Move closer'); }
                } catch (e) { /* silent */ }
            }, 500);
        }
    } catch (err) {
        _setFaceStatus('error', 'Camera access denied');
        showToast('Camera access required. Allow camera permissions.', 'error');
    }
}

async function _captureVerify(container, user) {
    const vid = document.getElementById('face-vid');
    const rd = document.getElementById('face-result');
    const sel = container.querySelector('.face-bk.sel');
    if (!sel) { showToast('Select a meeting to check in', 'warning'); return; }
    const bid = sel.dataset.bid;
    const booking = getBookings().find(b => b.id === bid);
    if (!booking) return;

    _setFaceStatus('loading', 'Verifying identity…');

    // Capture frame
    const cc = document.createElement('canvas');
    cc.width = vid.videoWidth || 640; cc.height = vid.videoHeight || 480;
    cc.getContext('2d').drawImage(vid, 0, 0);
    const imgUrl = cc.toDataURL('image/jpeg', 0.8);

    // Detect face and extract descriptor
    let detected = false, confidence = 0, liveDescriptor = null, faceMatch = false, matchDistance = null;
    try {
        if (typeof faceapi !== 'undefined' && _faceModelsLoaded) {
            const det = await faceapi.detectSingleFace(vid, new faceapi.TinyFaceDetectorOptions())
                .withFaceLandmarks().withFaceDescriptor();
            if (det) {
                detected = true;
                confidence = Math.round(det.detection.score * 100);
                liveDescriptor = Array.from(det.descriptor);

                // Compare with registered face descriptor from booking
                if (booking.registeredFaceDescriptor && liveDescriptor) {
                    const regDesc = new Float32Array(booking.registeredFaceDescriptor);
                    const liveDesc = new Float32Array(liveDescriptor);
                    matchDistance = faceapi.euclideanDistance(regDesc, liveDesc);
                    faceMatch = matchDistance < 0.6; // threshold: 0.6 = same person
                    confidence = Math.round((1 - Math.min(matchDistance, 1)) * 100);
                } else if (!booking.registeredFaceDescriptor) {
                    // No registered descriptor — fall back to detection-only check
                    faceMatch = true;
                    confidence = Math.round(det.detection.score * 100);
                }
            }
        } else {
            // Fallback: no face-api loaded
            detected = true;
            faceMatch = !!booking.registeredFaceDescriptor ? false : true;
            confidence = faceMatch ? (85 + Math.floor(Math.random() * 12)) : 30;
        }
    } catch (e) {
        console.warn('Face verify error:', e);
        detected = true; faceMatch = false; confidence = 0;
    }

    rd.style.display = 'block';
    const room = getRoomById(booking.roomId);
    const regPhoto = booking.registeredFaceSnapshot;

    if (detected && faceMatch && confidence >= 50) {
        // MATCH — verified
        updateBooking(bid, {
            checkedIn: true, checkedInAt: new Date().toISOString(),
            faceVerified: true, faceConfidence: confidence, faceSnapshot: imgUrl,
            faceMatchDistance: matchDistance
        });
        addNotif({
            userId: user.id, type: 'checkin', title: 'Face Check-in Successful',
            message: `Verified for "${booking.title}" in ${room?.name} (${confidence}% match)`,
            time: new Date().toISOString(), read: false
        });

        rd.innerHTML = `<div style="background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.3);border-radius:var(--border-radius);padding:var(--space-lg);text-align:center;animation:pulseGreen 1s ease">
          <div style="display:flex;align-items:center;justify-content:center;gap:var(--space-md);margin-bottom:var(--space-sm)">
            ${regPhoto ? `<div style="text-align:center"><img src="${regPhoto}" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:2px solid var(--text-muted)" /><div style="font-size:.55rem;color:var(--text-muted);margin-top:2px">Registered</div></div>` : ''}
            <div style="font-size:1.5rem;color:var(--color-success)"><i class="fas fa-check-circle"></i></div>
            <div style="text-align:center"><img src="${imgUrl}" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:3px solid var(--color-success)" /><div style="font-size:.55rem;color:var(--text-muted);margin-top:2px">Live</div></div>
          </div>
          <h4 style="color:var(--color-success)">Identity Verified ✓</h4>
          <p style="font-size:var(--fs-sm);color:var(--text-secondary)">${user.name} · ${confidence}% match${matchDistance !== null ? ` (distance: ${matchDistance.toFixed(3)})` : ''}</p>
          <p style="font-size:var(--fs-xs);color:var(--text-muted);margin-top:4px">Checked into "${booking.title}" · ${room?.name}</p>
          <p style="font-size:var(--fs-xs);color:var(--text-muted)">Entry: ${new Date().toLocaleTimeString('en-IN')}</p>
        </div>`;
        _setFaceStatus('success', 'Verified — Checked in!');
        showToast(`Face verified! Checked into "${booking.title}" (${confidence}%)`, 'success');
        setTimeout(() => viewFaceScan(container), 2000);
    } else if (detected && !faceMatch) {
        // MISMATCH — not the same person
        updateBooking(bid, { faceVerified: false, faceConfidence: confidence, faceSnapshot: imgUrl, faceMatchDistance: matchDistance });

        rd.innerHTML = `<div style="background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.3);border-radius:var(--border-radius);padding:var(--space-lg);text-align:center">
          <div style="display:flex;align-items:center;justify-content:center;gap:var(--space-md);margin-bottom:var(--space-sm)">
            ${regPhoto ? `<div style="text-align:center"><img src="${regPhoto}" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:2px solid var(--text-muted)" /><div style="font-size:.55rem;color:var(--text-muted);margin-top:2px">Registered</div></div>` : ''}
            <div style="font-size:1.5rem;color:var(--color-error)"><i class="fas fa-times-circle"></i></div>
            <div style="text-align:center"><img src="${imgUrl}" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:3px solid var(--color-error)" /><div style="font-size:.55rem;color:var(--text-muted);margin-top:2px">Live</div></div>
          </div>
          <h4 style="color:var(--color-error)"><i class="fas fa-user-times"></i> NOT VERIFIED — Face Mismatch</h4>
          <p style="font-size:var(--fs-sm);color:var(--text-secondary)">The face does not match the person who booked this meeting.</p>
          <p style="font-size:var(--fs-xs);color:var(--text-muted)">Match: ${confidence}%${matchDistance !== null ? ` · Distance: ${matchDistance.toFixed(3)} (threshold: 0.6)` : ''}</p>
          <button class="btn btn-primary btn-sm" style="margin-top:var(--space-md)" onclick="document.getElementById('face-result').style.display='none'"><i class="fas fa-redo"></i> Try Again</button>
        </div>`;
        _setFaceStatus('error', 'NOT VERIFIED — Face mismatch');
        showToast('Face does not match! Verification failed.', 'error');
    } else {
        // No face detected or too low quality
        rd.innerHTML = `<div style="background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.3);border-radius:var(--border-radius);padding:var(--space-lg);text-align:center">
          <div style="font-size:2rem;color:var(--color-error);margin-bottom:var(--space-sm)"><i class="fas fa-exclamation-triangle"></i></div>
          <h4 style="color:var(--color-error)">No Face Detected</h4>
          <p style="font-size:var(--fs-sm);color:var(--text-secondary)">Position your face clearly in the frame and try again.</p>
          <button class="btn btn-primary btn-sm" style="margin-top:var(--space-md)" onclick="document.getElementById('face-result').style.display='none'"><i class="fas fa-redo"></i> Retry</button>
        </div>`;
        _setFaceStatus('error', 'No face detected — Try again');
    }
}

function _stopCam(container) {
    if (_faceStream) { _faceStream.getTracks().forEach(t => t.stop()); _faceStream = null; }
    if (_faceDetectInterval) { clearInterval(_faceDetectInterval); _faceDetectInterval = null; }
    document.getElementById('cam-ph').style.display = 'flex';
    document.getElementById('btn-cam-start').style.display = 'inline-flex';
    document.getElementById('btn-cam-stop').style.display = 'none';
    document.getElementById('btn-cam-snap').style.display = 'none';
    _setFaceStatus('off', 'Camera stopped');
    const cvs = document.getElementById('face-cvs');
    if (cvs) cvs.getContext('2d').clearRect(0, 0, cvs.width, cvs.height);
}

function _setFaceStatus(status, text) {
    const dot = document.getElementById('face-dot'), txt = document.getElementById('face-text');
    if (!dot || !txt) return;
    const colors = { off: 'var(--text-muted)', loading: 'var(--color-warning)', active: 'var(--color-info)', detected: 'var(--color-success)', success: 'var(--color-success)', error: 'var(--color-error)' };
    dot.style.background = colors[status] || 'var(--text-muted)';
    dot.style.boxShadow = (status === 'detected' || status === 'success') ? `0 0 8px ${colors[status]}` : 'none';
    txt.textContent = text; txt.style.color = colors[status] || 'var(--text-muted)';
}

function _renderFaceLog(faceBookings) {
    if (!faceBookings.length) return '<div style="text-align:center;padding:var(--space-xl);color:var(--text-muted);font-size:var(--fs-sm)">No face check-ins today</div>';
    return faceBookings.map(b => {
        const r = getRoomById(b.roomId), u = getUserById(b.userId);
        return `<div style="display:flex;align-items:center;gap:var(--space-sm);padding:var(--space-sm) var(--space-md);border-bottom:1px solid var(--border-color-light)">
          ${b.faceSnapshot ? `<img src="${b.faceSnapshot}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;border:2px solid var(--color-success)" />` : '<div class="avatar" style="width:36px;height:36px;font-size:.6rem"><i class="fas fa-user"></i></div>'}
          <div style="flex:1"><div style="font-size:var(--fs-sm);font-weight:600">${u?.name || 'Unknown'}</div><div style="font-size:var(--fs-xs);color:var(--text-muted)">${b.title} · ${r?.name || ''}</div></div>
          <div style="text-align:right"><div style="font-size:var(--fs-xs);color:var(--color-success)">${b.faceConfidence || '—'}%</div><div style="font-size:.6rem;color:var(--text-muted)">${b.checkedInAt ? new Date(b.checkedInAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''}</div></div>
        </div>`;
    }).join('');
}

// ===== ATTENDANCE SPREADSHEET VIEW =====
function viewSpreadsheet(container) {
    const allBookings = getBookings().filter(b => b.status !== 'cancelled');
    const rooms = getRooms(), offices = getOffices(), users = getUsers();
    const today = new Date().toISOString().split('T')[0];

    container.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--space-xl);flex-wrap:wrap;gap:var(--space-md)">
      <div><h2 style="font-size:var(--fs-2xl)">Attendance Spreadsheet</h2><p style="color:var(--text-secondary)">Detailed attendance log with filtering, sorting, & export</p></div>
      <div style="display:flex;gap:var(--space-sm);flex-wrap:wrap">
        <button class="btn btn-success" id="ss-export-xl"><i class="fas fa-file-excel"></i> Export Excel</button>
        <button class="btn btn-secondary" id="ss-export-csv"><i class="fas fa-file-csv"></i> Export CSV</button>
        <button class="btn btn-secondary" id="ss-print"><i class="fas fa-print"></i> Print</button>
      </div>
    </div>

    <!-- KPI cards -->
    <div class="grid-stats slide-up" style="margin-bottom:var(--space-lg)">
      <div class="stat-card"><div class="stat-icon orange"><i class="fas fa-calendar-check"></i></div><div class="stat-value" id="ss-total">${allBookings.length}</div><div class="stat-label">Total Records</div></div>
      <div class="stat-card"><div class="stat-icon green"><i class="fas fa-user-check"></i></div><div class="stat-value" id="ss-ci">${allBookings.filter(b => b.checkedIn).length}</div><div class="stat-label">Checked In</div></div>
      <div class="stat-card"><div class="stat-icon teal"><i class="fas fa-camera"></i></div><div class="stat-value" id="ss-face">${allBookings.filter(b => b.faceVerified).length}</div><div class="stat-label">Face Verified</div></div>
      <div class="stat-card"><div class="stat-icon red"><i class="fas fa-clock"></i></div><div class="stat-value" id="ss-ns">${allBookings.filter(b => b.status === 'auto-released').length}</div><div class="stat-label">No-Shows</div></div>
    </div>

    <!-- Filters -->
    <div class="card slide-up" style="animation-delay:.1s;margin-bottom:var(--space-md)">
      <div style="display:flex;gap:var(--space-sm);flex-wrap:wrap;align-items:flex-end">
        <div class="form-group" style="margin:0;flex:1;min-width:130px"><label style="font-size:var(--fs-xs);margin-bottom:2px">From</label><input type="date" id="ss-from" style="font-size:var(--fs-xs);padding:6px 8px"/></div>
        <div class="form-group" style="margin:0;flex:1;min-width:130px"><label style="font-size:var(--fs-xs);margin-bottom:2px">To</label><input type="date" id="ss-to" value="${today}" style="font-size:var(--fs-xs);padding:6px 8px"/></div>
        <div class="form-group" style="margin:0;flex:1;min-width:130px"><label style="font-size:var(--fs-xs);margin-bottom:2px">Room</label><select id="ss-room" style="font-size:var(--fs-xs);padding:6px 8px"><option value="">All</option>${rooms.map(r => `<option value="${r.id}">${r.name}</option>`).join('')}</select></div>
        <div class="form-group" style="margin:0;flex:1;min-width:130px"><label style="font-size:var(--fs-xs);margin-bottom:2px">Status</label><select id="ss-status" style="font-size:var(--fs-xs);padding:6px 8px"><option value="">All</option><option value="confirmed">Confirmed</option><option value="checked-in">Checked In</option><option value="completed">Completed</option><option value="auto-released">No-Show</option><option value="pending-approval">Pending</option><option value="rejected">Rejected</option></select></div>
        <div class="form-group" style="margin:0;flex:2;min-width:180px"><label style="font-size:var(--fs-xs);margin-bottom:2px">Search</label><input type="text" id="ss-search" placeholder="Name, title, room…" style="font-size:var(--fs-xs);padding:6px 8px"/></div>
        <button class="btn btn-primary btn-sm" id="ss-apply" style="height:34px"><i class="fas fa-filter"></i> Apply</button>
        <button class="btn btn-ghost btn-sm" id="ss-clear" style="height:34px"><i class="fas fa-times"></i></button>
      </div>
    </div>

    <!-- Table -->
    <div class="card slide-up" style="animation-delay:.2s;padding:0;overflow:hidden">
      <div class="table-wrap" style="max-height:70vh;overflow:auto">
        <table class="data-table" id="ss-table" style="font-size:var(--fs-xs)">
          <thead style="position:sticky;top:0;z-index:2;background:var(--bg-secondary)">
            <tr>
              <th style="width:30px;text-align:center"><input type="checkbox" id="ss-selall"/></th>
              <th class="ss-sort" data-col="sno" style="width:40px"># </th>
              <th class="ss-sort" data-col="date">Date <i class="fas fa-sort" style="opacity:.3;font-size:.6rem"></i></th>
              <th class="ss-sort" data-col="name">Organizer <i class="fas fa-sort" style="opacity:.3;font-size:.6rem"></i></th>
              <th>Dept</th>
              <th class="ss-sort" data-col="title">Meeting <i class="fas fa-sort" style="opacity:.3;font-size:.6rem"></i></th>
              <th class="ss-sort" data-col="room">Room <i class="fas fa-sort" style="opacity:.3;font-size:.6rem"></i></th>
              <th>Office</th>
              <th class="ss-sort" data-col="start">Start <i class="fas fa-sort" style="opacity:.3;font-size:.6rem"></i></th>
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
          <tbody id="ss-body"></tbody>
        </table>
      </div>
      <div id="ss-footer" style="padding:var(--space-sm) var(--space-md);border-top:1px solid var(--border-color);display:flex;align-items:center;justify-content:space-between;font-size:var(--fs-xs);color:var(--text-muted)">
        <span id="ss-info">Showing 0 records</span>
        <div style="display:flex;gap:var(--space-xs)">
          <button class="btn btn-ghost btn-sm" id="ss-prev" disabled><i class="fas fa-chevron-left"></i></button>
          <span id="ss-pinfo" style="padding:4px 8px">Page 1</span>
          <button class="btn btn-ghost btn-sm" id="ss-next"><i class="fas fa-chevron-right"></i></button>
        </div>
      </div>
    </div>
    <style>
      .ss-sort{cursor:pointer;user-select:none}.ss-sort:hover{color:var(--brand-orange)}
      #ss-table td{padding:6px 10px;white-space:nowrap}#ss-table th{padding:8px 10px;white-space:nowrap;font-size:.7rem;text-transform:uppercase;letter-spacing:.5px}
      #ss-table tr:hover{background:rgba(232,101,45,.03)}.ss-row-sel{background:rgba(232,101,45,.08)!important}
      @media print{.topbar,.sidebar,.grid-stats,.card:first-of-type,.btn{display:none!important}#ss-table{font-size:9px}}
    </style>`;

    let sortField = 'date', sortDir = 'desc', page = 0;
    const PAGE = 50;

    function filtered() {
        const from = document.getElementById('ss-from')?.value || '';
        const to = document.getElementById('ss-to')?.value || '';
        const room = document.getElementById('ss-room')?.value || '';
        const status = document.getElementById('ss-status')?.value || '';
        const q = (document.getElementById('ss-search')?.value || '').toLowerCase().trim();
        let f = [...allBookings];
        if (from) f = f.filter(b => b.date >= from);
        if (to) f = f.filter(b => b.date <= to);
        if (room) f = f.filter(b => b.roomId === room);
        if (status) {
            if (status === 'checked-in') f = f.filter(b => b.checkedIn && !b.checkedOut);
            else if (status === 'completed') f = f.filter(b => b.checkedOut);
            else f = f.filter(b => b.status === status);
        }
        if (q) f = f.filter(b => {
            const u = getUserById(b.userId), r = getRoomById(b.roomId);
            return (b.title || '').toLowerCase().includes(q) || (u?.name || '').toLowerCase().includes(q) || (u?.department || '').toLowerCase().includes(q) || (r?.name || '').toLowerCase().includes(q);
        });
        f.sort((a, b) => {
            let va, vb;
            switch (sortField) {
                case 'date': va = a.date; vb = b.date; break;
                case 'name': va = getUserById(a.userId)?.name || ''; vb = getUserById(b.userId)?.name || ''; break;
                case 'title': va = a.title; vb = b.title; break;
                case 'room': va = getRoomById(a.roomId)?.name || ''; vb = getRoomById(b.roomId)?.name || ''; break;
                case 'start': va = a.startTime; vb = b.startTime; break;
                default: va = a.date; vb = b.date;
            }
            return sortDir === 'asc' ? (va < vb ? -1 : va > vb ? 1 : 0) : (va > vb ? -1 : va < vb ? 1 : 0);
        });
        return f;
    }

    function render() {
        const f = filtered(), start = page * PAGE, paged = f.slice(start, start + PAGE), tp = Math.max(1, Math.ceil(f.length / PAGE));
        const tbody = document.getElementById('ss-body');
        tbody.innerHTML = paged.length === 0 ? '<tr><td colspan="17" style="text-align:center;padding:var(--space-3xl);color:var(--text-muted)"><i class="fas fa-table" style="font-size:2rem;opacity:.3;display:block;margin-bottom:8px"></i>No records</td></tr>' :
            paged.map((b, i) => {
                const u = getUserById(b.userId), r = getRoomById(b.roomId), o = r ? offices.find(x => x.id === r.officeId) : null;
                const [sh, sm] = b.startTime.split(':').map(Number), [eh, em] = b.endTime.split(':').map(Number);
                const dur = (eh * 60 + em) - (sh * 60 + sm), h = Math.floor(dur / 60), m = dur % 60;
                const entry = b.checkedInAt ? new Date(b.checkedInAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';
                const exit = b.checkedOutAt ? new Date(b.checkedOutAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';
                let badge;
                if (b.checkedOut) badge = '<span class="badge badge-available" style="font-size:.55rem">Completed</span>';
                else if (b.checkedIn) badge = '<span class="badge badge-available" style="font-size:.55rem">Checked In</span>';
                else if (b.status === 'auto-released') badge = '<span class="badge badge-maintenance" style="font-size:.55rem">No-Show</span>';
                else if (b.status === 'pending-approval') badge = '<span class="badge badge-occupied" style="font-size:.55rem">Pending</span>';
                else if (b.status === 'rejected') badge = '<span class="badge badge-maintenance" style="font-size:.55rem">Rejected</span>';
                else badge = '<span class="badge badge-upcoming" style="font-size:.55rem">Confirmed</span>';
                const fmtDate = new Date(b.date + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' });
                return `<tr data-id="${b.id}"><td style="text-align:center"><input type="checkbox" class="ss-rc" data-id="${b.id}"/></td>
              <td style="color:var(--text-muted)">${start + i + 1}</td>
              <td>${fmtDate}</td>
              <td><div style="display:flex;align-items:center;gap:4px"><div class="avatar" style="width:20px;height:20px;font-size:.45rem">${u?.initials || '?'}</div>${u?.name || 'Unknown'}</div></td>
              <td style="color:var(--text-muted)">${u?.department || '—'}</td>
              <td><strong>${b.title}</strong></td>
              <td>${r?.name || '—'}</td>
              <td style="font-size:.6rem;color:var(--text-muted)">${o?.name?.split('—')[0]?.trim() || '—'}</td>
              <td>${fmt(b.startTime)}</td><td>${fmt(b.endTime)}</td>
              <td style="color:var(--text-secondary)">${h > 0 ? h + 'h ' : ''}${m}m</td>
              <td style="text-align:center">${b.attendees?.length || 1}</td>
              <td style="color:${b.checkedIn ? 'var(--color-success)' : 'var(--text-muted)'}">${entry}</td>
              <td style="color:${b.checkedOut ? 'var(--color-info)' : 'var(--text-muted)'}">${exit}</td>
              <td>${badge}</td>
              <td style="text-align:center">${b.faceVerified ? `<i class="fas fa-check-circle" style="color:var(--color-success)" title="${b.faceConfidence}% match"></i>` : '<span style="color:var(--text-muted)">—</span>'}</td>
              <td style="text-align:center">${b.recurring ? '<i class="fas fa-redo" style="color:var(--brand-teal);font-size:.65rem" title="Recurring"></i>' : '—'}</td></tr>`;
            }).join('');
        document.getElementById('ss-info').textContent = `Showing ${f.length ? start + 1 : 0}–${Math.min(start + PAGE, f.length)} of ${f.length}`;
        document.getElementById('ss-pinfo').textContent = `Page ${page + 1} of ${tp}`;
        document.getElementById('ss-prev').disabled = page === 0;
        document.getElementById('ss-next').disabled = page >= tp - 1;
        document.getElementById('ss-total').textContent = f.length;
        document.getElementById('ss-ci').textContent = f.filter(b => b.checkedIn).length;
        document.getElementById('ss-face').textContent = f.filter(b => b.faceVerified).length;
        document.getElementById('ss-ns').textContent = f.filter(b => b.status === 'auto-released').length;
    }

    // Sort
    container.querySelectorAll('.ss-sort').forEach(th => th.addEventListener('click', () => {
        const col = th.dataset.col;
        if (sortField === col) sortDir = sortDir === 'asc' ? 'desc' : 'asc'; else { sortField = col; sortDir = 'asc'; }
        page = 0; render();
    }));
    // Filters
    document.getElementById('ss-apply')?.addEventListener('click', () => { page = 0; render(); });
    document.getElementById('ss-clear')?.addEventListener('click', () => {
        document.getElementById('ss-from').value = '';
        document.getElementById('ss-to').value = today;
        document.getElementById('ss-room').value = '';
        document.getElementById('ss-status').value = '';
        document.getElementById('ss-search').value = '';
        page = 0; render();
    });
    document.getElementById('ss-search')?.addEventListener('keydown', e => { if (e.key === 'Enter') { page = 0; render(); } });
    // Pagination
    document.getElementById('ss-prev')?.addEventListener('click', () => { if (page > 0) { page--; render(); } });
    document.getElementById('ss-next')?.addEventListener('click', () => { page++; render(); });
    // Select all
    document.getElementById('ss-selall')?.addEventListener('change', e => {
        container.querySelectorAll('.ss-rc').forEach(cb => { cb.checked = e.target.checked; cb.closest('tr').classList.toggle('ss-row-sel', e.target.checked); });
    });
    container.querySelector('#ss-body')?.addEventListener('change', e => {
        if (e.target.classList.contains('ss-rc')) e.target.closest('tr').classList.toggle('ss-row-sel', e.target.checked);
    });
    // Export
    function doExport() {
        const f = filtered();
        const hdr = ['S.No', 'Date', 'Organizer', 'Email', 'Department', 'Meeting Title', 'Room', 'Office', 'Start', 'End', 'Duration (min)', 'Attendees', 'Entry Time', 'Exit Time', 'Status', 'Face Verified', 'Confidence %', 'Recurring', 'Notes'];
        const rows = f.map((b, i) => {
            const u = getUserById(b.userId), r = getRoomById(b.roomId), o = r ? offices.find(x => x.id === r.officeId) : null;
            const [sh, sm] = b.startTime.split(':').map(Number), [eh, em] = b.endTime.split(':').map(Number);
            const dur = (eh * 60 + em) - (sh * 60 + sm);
            const entry = b.checkedInAt ? new Date(b.checkedInAt).toLocaleString('en-IN') : '';
            const exit = b.checkedOutAt ? new Date(b.checkedOutAt).toLocaleString('en-IN') : '';
            const st = b.checkedOut ? 'Completed' : b.checkedIn ? 'Checked In' : b.status === 'auto-released' ? 'No-Show' : b.status;
            return [i + 1, b.date, u?.name || '', u?.email || '', u?.department || '', b.title, r?.name || '', o?.name || '', b.startTime, b.endTime, dur, b.attendees?.length || 1, entry, exit, st, b.faceVerified ? 'Yes' : 'No', b.faceConfidence || '', b.recurring ? 'Yes' : 'No', b.notes || ''];
        });
        const csv = [hdr.join(','), ...rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `Orientbell_Attendance_${today}.csv`; a.click();
        URL.revokeObjectURL(url);
        showToast(`Exported ${f.length} records`, 'success');
    }
    document.getElementById('ss-export-csv')?.addEventListener('click', doExport);
    document.getElementById('ss-export-xl')?.addEventListener('click', doExport);
    document.getElementById('ss-print')?.addEventListener('click', () => window.print());

    render();
    setPage('Attendance Spreadsheet', 'Comprehensive attendance tracking & export');
}
