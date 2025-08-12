// Validation & UI helpers
document.getElementById('name').addEventListener('keypress', function (e) {
  const char = String.fromCharCode(e.keyCode || e.which);
  if (!/^[a-zA-Z\s]+$/.test(char)) e.preventDefault();
});

const phoneInput = document.getElementById('phone');
phoneInput.addEventListener('keypress', function (e) {
  const char = String.fromCharCode(e.keyCode || e.which);
  if (!/\d/.test(char) || this.value.length >= 10) e.preventDefault();
});
phoneInput.addEventListener('input', function () {
  this.value = this.value.replace(/\D/g, '').slice(0, 10);
});

flatpickr("#dob", {
  dateFormat: "Y-m-d",
  minDate: "1990-01-01",
  maxDate: "2010-12-31",
  allowInput: false,
  onChange: function (selectedDates, dateStr) {
    if (dateStr) calculateAge(dateStr);
    else document.getElementById("age").value = "";
  }
});

function calculateAge(dateStr) {
  if (!dateStr) { document.getElementById("age").value = ""; return; }
  let birthDate = new Date(dateStr);
  let today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  let monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) age--;
  document.getElementById("age").value = age;
}

document.getElementById('terms').addEventListener('change', function () {
  document.getElementById('submitBtn').disabled = !this.checked;
});

// Elements
const form = document.getElementById('form');
const submitBtn = document.getElementById('submitBtn');
const viewBtn = document.getElementById('viewBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const listContainer = document.getElementById('listContainer');
const studentTableBody = document.getElementById('studentTableBody');
const searchBox = document.getElementById('searchBox');
const refreshBtn = document.getElementById('refreshBtn');
const hideListBtn = document.getElementById('hideListBtn');

// Initial state: hide view button and list
viewBtn.classList.add('hidden');
listContainer.style.display = 'none';

// Form submit: create (POST)
form.addEventListener('submit', function (e) {
  e.preventDefault();
  // gather values
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const dob = document.getElementById('dob').value;
  const age = document.getElementById('age').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const address = document.getElementById('address').value.trim();
  const state = document.getElementById('state').value.trim();
  const district = document.getElementById('district').value.trim();
  const place = document.getElementById('place').value.trim();
  const course = document.getElementById('course').value;

  let gender = '';
  document.querySelectorAll('input[name="gender"]').forEach(g => { if (g.checked) gender = g.value; });

  // validation (same as before)
  if (!/^[A-Za-z\s]+$/.test(name)) { alert('Name must contain only letters.'); return; }
  if (!email.includes('@') || !email.includes('.')) { alert('Please enter a valid email.'); return; }
  if (phone.length !== 10) { alert('Phone number must be exactly 10 digits.'); return; }
  if (!dob) { alert('Please select a valid Date of Birth.'); return; }
  const dobDate = new Date(dob);
  if (dobDate < new Date('1990-01-01') || dobDate > new Date('2010-12-31')) { alert('Date of Birth must be between 1990 and 2010.'); return; }
  if (!age || age < 15 || age > 100) { alert('Age must be between 15 and 100.'); return; }
  if (!gender) { alert('Please select a gender.'); return; }
  if (!address || !state || !district || !place) { alert('Please complete the address fields.'); return; }
  if (!course) { alert('Please select a course.'); return; }
  if (!document.getElementById('terms').checked) { alert('You must agree to the Terms and Conditions.'); return; }

  const payload = { name, email, dob, age: Number(age), gender, phone, address, state, district, place, course };

  fetch("http://localhost:8080/Student_register/RegisterStudent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  })
    .then(async r => {
      const txt = await r.text();
      try { return JSON.parse(txt); } catch (e) { throw new Error(txt || 'Server error'); }
    })
    .then(res => {
      if (res.status === "success") {
        alert(res.message || "Student registered");
        form.reset();
        submitBtn.disabled = true;
        // show view button after successful registration
        viewBtn.classList.remove('hidden');
      } else {
        alert(res.message || "Insert failed");
      }
    })
    .catch(err => {
      console.error(err); 
      alert("Failed to register: " + (err.message || ""));
    });
});

// View button click: toggle list visibility and load students
viewBtn.addEventListener('click', () => {
  listContainer.style.display = 'block';
  getAndShowStudents();
});

// Hide list
hideListBtn.addEventListener('click', () => {
  listContainer.style.display = 'none';
});

// Refresh / Search handlers
refreshBtn.addEventListener('click', getAndShowStudents);
searchBox.addEventListener('input', function () {
  const q = this.value.trim().toLowerCase();
  fetch("http://localhost:8080/Student_register/RegisterStudent")
    .then(r => r.json())
    .then(list => {
      const filtered = list.filter(s => (s.name || '').toLowerCase().includes(q) || (s.course || '').toLowerCase().includes(q));
      renderStudentTable(filtered);
    }).catch(console.error);
});

// Fetch & render
function getAndShowStudents() {
  fetch("http://localhost:8080/Student_register/RegisterStudent")
    .then(r => r.json())
    .then(list => {
      renderStudentTable(Array.isArray(list) ? list : []);
      listContainer.style.display = 'block';
    })
    .catch(err => {
      console.error(err);
      alert("Failed to fetch students.");
    });
}

// Render student table with inline edit controls
function renderStudentTable(students) {
  if (!students || students.length === 0) {
    studentTableBody.innerHTML = `<tr><td colspan="13" class="small">No students found.</td></tr>`;
    return;
  }

  const rows = students.map(s => {
    // escape values for safety
    const esc = v => (v === null || v === undefined) ? '' : String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    return `<tr data-id="${s.id}">
      <td class="c-id">${s.id}</td>
      <td class="c-name">${esc(s.name)}</td>
      <td class="c-email">${esc(s.email)}</td>
      <td class="c-dob">${esc(s.dob)}</td>
      <td class="c-age">${s.age}</td>
      <td class="c-gender">${esc(s.gender)}</td>
      <td class="c-phone">${esc(s.phone)}</td>
      <td class="c-address">${esc(s.address)}</td>
      <td class="c-state">${esc(s.state)}</td>
      <td class="c-district">${esc(s.district)}</td>
      <td class="c-place">${esc(s.place)}</td>
      <td class="c-course">${esc(s.course)}</td>
      <td class="c-actions">
        <button class="action-btn action-edit" title="Edit" onclick="startInlineEdit(this)">
    <img src="edit.png" alt="Edit">
  </button>
  <button class="action-btn action-delete" title="Delete" onclick="deleteStudent(${s.id})">
    <img src="delete.png" alt="Delete">
  </button>
      </td>
    </tr>`;  
  }).join('');
  studentTableBody.innerHTML = rows;
}

// Inline edit: turn row into inputs and show Save/Cancel
window.startInlineEdit = function(btn) {
  const tr = btn.closest('tr');
  const id = tr.dataset.id;
  if (!id) return;
  // prevent multiple rows editing
  const editing = document.querySelector('tr.editing');
  if (editing) { alert('Finish editing the other row first.'); return; }

  tr.classList.add('editing');
  const getText = cls => tr.querySelector('.' + cls).textContent.trim();

  const name = getText('c-name');
  const email = getText('c-email');
  const dob = getText('c-dob');
  const age = getText('c-age');
  const gender = getText('c-gender');
  const phone = getText('c-phone');
  const address = getText('c-address');
  const state = getText('c-state');
  const district = getText('c-district');
  const place = getText('c-place');
  const course = getText('c-course');

  // replace cells with inputs
  tr.querySelector('.c-name').innerHTML = `<input class="table-input edit-name" value="${escapeHtmlAttr(name)}">`;
  tr.querySelector('.c-email').innerHTML = `<input class="table-input edit-email" value="${escapeHtmlAttr(email)}">`;
  tr.querySelector('.c-dob').innerHTML = `<input class="table-input edit-dob" value="${escapeHtmlAttr(dob)}">`;
  tr.querySelector('.c-age').innerHTML = `<input class="table-input edit-age" value="${escapeHtmlAttr(age)}" type="number" min="15" max="100">`;
  tr.querySelector('.c-gender').innerHTML = `<select class="table-input edit-gender">
    <option ${gender==='male' ? 'selected' : ''} value="male">male</option>
    <option ${gender==='female' ? 'selected' : ''} value="female">female</option>
    <option ${gender==='other' ? 'selected' : ''} value="other">other</option>
  </select>`;
  tr.querySelector('.c-phone').innerHTML = `<input class="table-input edit-phone" value="${escapeHtmlAttr(phone)}">`;
  tr.querySelector('.c-address').innerHTML = `<textarea class="table-textarea edit-address">${escapeHtmlAttr(address)}</textarea>`;
  tr.querySelector('.c-state').innerHTML = `<input class="table-input edit-state" value="${escapeHtmlAttr(state)}">`;
  tr.querySelector('.c-district').innerHTML = `<input class="table-input edit-district" value="${escapeHtmlAttr(district)}">`;
  tr.querySelector('.c-place').innerHTML = `<input class="table-input edit-place" value="${escapeHtmlAttr(place)}">`;
  tr.querySelector('.c-course').innerHTML = `<input class="table-input edit-course" value="${escapeHtmlAttr(course)}">`;

  // replace action buttons with Save / Cancel
  tr.querySelector('.c-actions').innerHTML = `
    <button class="action-btn action-save" onclick="saveInlineEdit(this, ${id})">Save</button>
    <button class="action-btn action-cancel" onclick="cancelInlineEdit(this)">Cancel</button>
  `;

  // make DOB input a normal text date; for better UX you could attach flatpickr here too
};

// Save inline edit (PUT)
window.saveInlineEdit = function(btn, id) {
  const tr = btn.closest('tr');
  if (!tr) return;

  const payload = {
    name: tr.querySelector('.edit-name').value.trim(),
    email: tr.querySelector('.edit-email').value.trim(),
    dob: tr.querySelector('.edit-dob').value.trim(),
    age: Number(tr.querySelector('.edit-age').value),
    gender: tr.querySelector('.edit-gender').value,
    phone: tr.querySelector('.edit-phone').value.trim(),
    address: tr.querySelector('.edit-address').value.trim(),
    state: tr.querySelector('.edit-state').value.trim(),
    district: tr.querySelector('.edit-district').value.trim(),
    place: tr.querySelector('.edit-place').value.trim(),
    course: tr.querySelector('.edit-course').value.trim()
  };

  // basic client-side validation (similar to form)
  if (!/^[A-Za-z\s]+$/.test(payload.name)) { alert('Name must contain only letters.'); return; }
  if (!payload.email.includes('@') || !payload.email.includes('.')) { alert('Please enter a valid email.'); return; }
  if (!/^\d{10}$/.test(payload.phone)) { alert('Phone must be 10 digits.'); return; }
  if (!payload.dob) { alert('DOB required'); return; }
  if (!payload.age || payload.age < 15 || payload.age > 100) { alert('Age must be 15-100'); return; }

  fetch(`http://localhost:8080/Student_register/RegisterStudent/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  })
    .then(r => r.json())
    .then(resp => {
      if (resp.status === "success") {
        alert(resp.message || "Updated");
        getAndShowStudents();
      } else {
        alert(resp.message || "Update failed");
      }
    })
    .catch(err => {
      console.error(err);
      alert("Update failed: " + (err.message || ""));
    });
};

// Cancel inline edit -> rerender that row by fetching single student
window.cancelInlineEdit = function(btn) {
  const tr = btn.closest('tr');
  const id = tr.dataset.id;
  if (!id) return;
  // fetch fresh row and replace
  fetch(`http://localhost:8080/Student_register/RegisterStudent/${id}`)
    .then(r => r.json())
    .then(data => {
      if (data && data.id) {
        // replace row html by rendering that single row
        const newRowHtml = `<tr data-id="${data.id}">
          <td class="c-id">${data.id}</td>
          <td class="c-name">${escapeHtml(data.name)}</td>
          <td class="c-email">${escapeHtml(data.email)}</td>
          <td class="c-dob">${escapeHtml(data.dob)}</td>
          <td class="c-age">${data.age}</td>
          <td class="c-gender">${escapeHtml(data.gender)}</td>
          <td class="c-phone">${escapeHtml(data.phone)}</td>
          <td class="c-address">${escapeHtml(data.address)}</td>
          <td class="c-state">${escapeHtml(data.state)}</td>
          <td class="c-district">${escapeHtml(data.district)}</td>
          <td class="c-place">${escapeHtml(data.place)}</td>
          <td class="c-course">${escapeHtml(data.course)}</td>
          <td class="c-actions">
           <button class="action-btn action-edit" title="Edit" onclick="startInlineEdit(this)">
    <img src="edit.png" alt="Edit">
  </button>
  <button class="action-btn action-delete" title="Delete" onclick="deleteStudent(${s.id})">
    <img src="delete.png" alt="Delete">
  </button>
          </td>
        </tr>`;
        tr.outerHTML = newRowHtml;
      } else {
        // if not found, refresh whole table
        getAndShowStudents();
      }
    }).catch(() => getAndShowStudents());
};

// Delete student
window.deleteStudent = function(id) {
  if (!confirm("Are you sure you want to delete this student?")) return;
  fetch(`http://localhost:8080/Student_register/RegisterStudent/${id}`, {
    method: "DELETE"
  })
    .then(r => r.json())
    .then(resp => {
      if (resp.status === "success") {
        alert(resp.message || "Deleted");
        getAndShowStudents();
      } else {
        alert(resp.message || "Delete failed");
      }
    })
    .catch(err => {
      console.error(err);
      alert("Delete failed: " + (err.message || ""));
    });
};

// Utility helpers
function escapeHtml(s) {
  if (s === null || s === undefined) return '';
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function escapeHtmlAttr(s) {
  return escapeHtml(s).replace(/"/g,'&quot;');
}


