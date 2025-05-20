function logout() {
  localStorage.removeItem("username");
    localStorage.removeItem("studentId");
    alert('로그아웃 되었습니다.');
    window.location.href = "/login";
}

const username = localStorage.getItem("username");
    const studentId = localStorage.getItem("studentId");

    if (username && studentId) {
        document.getElementById("professorname").textContent = `${username} 교수님`;
    } else {
        document.getElementById("professorname").textContent = "로그인 정보 없음";
    }

function lectureSelected() {
  const selectBox = document.querySelector('.lecture-select');
  const selectedLecture = selectBox.options[selectBox.selectedIndex].text;

  if (selectBox.value !== "") {
    document.querySelector('.content').innerHTML = `
      <h2>${selectedLecture}</h2>
      <button id="attendanceBtn" class="management-btn" onclick="manageAttendance()">출석 관리</button>
      <button id="gradesBtn" class="management-btn" onclick="manageGrades()">성적 관리</button>
      <button id="rollbookBtn" class="management-btn" onclick="viewRollbook()">출석부</button>
      <div id="details">${selectedLecture}의 상세 정보가 표시됩니다.</div>
    `;
  } else {
    document.querySelector('.content').innerHTML = `
      <h2>환영합니다!</h2>
      <p>강의를 선택하면 이곳에 상세 정보가 표시됩니다.</p>
    `;
  }
}

document.addEventListener("DOMContentLoaded", function () {
  const selectBox = document.querySelector('.lecture-select');

  if (selectBox) {
    // localStorage에서 사용자 정보 가져오기
    const userType = localStorage.getItem("userType");
    const professorId = localStorage.getItem("userId");

    fetch(`/courses?userType=${userType}&professorId=${professorId}`)
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          // 기존 옵션 초기화
          selectBox.innerHTML = '<option value="">강의를 선택하세요</option>';

          // 강의 목록을 select box에 추가
          data.courses.forEach(course => {
            const option = document.createElement('option');
            option.value = course.COURSE_CODE + '-' + course.CLASS_SECTION;  // COURSE_CODE와 SECTION을 조합하여 고유값 설정
            option.textContent = `${course.COURSE_NAME} (${course.CLASS_SECTION})`;  // 과목명과 분반을 함께 표시
            selectBox.appendChild(option);
          });
        } else {
          console.error('강의 목록을 불러오는 중 오류 발생');
        }
      })
      .catch(error => console.error('데이터 요청 실패:', error));
  }
});

function manageAttendance() {
  const selectBox = document.querySelector('.lecture-select');
  const selectedCourseCode = selectBox.value;
  const professorId = localStorage.getItem("studentId");

  if (selectedCourseCode && professorId) {
    console.log(`선택된 강의 코드: ${selectedCourseCode}`);

    const [courseCode, section] = selectedCourseCode.split('-');
    console.log(`강의 코드: ${courseCode}, 분반: ${section}`);

    fetch(`/manage-attendance?courseCode=${courseCode}&section=${section}&professorId=${professorId}`)
      .then(response => response.json())
      .then(data => {
        console.log('서버에서 받은 데이터:', data);
        if (data.success) {
          const students = data.students;
          const attendanceData = data.attendanceData || []; // ✅ undefined 방지

          document.getElementById('details').innerHTML = `
            <div class="attendance-controls">
              출결 날짜: <input type="date" id="attendance-date">
              교시: <select id="attendance-period">
                ${[...Array(15)].map((_, i) => `<option value="${i + 1}">${i + 1}교시</option>`).join('')}
              </select>
              <button onclick="saveAttendance()">출결 저장</button>
            </div>
            <table>
              <thead>
                <tr>
                  <th>이름</th>
                  <th>학번</th>
                  <th>학년</th>
                  <th>학과</th>
                  <th>상태</th>
                </tr>
              </thead>
              <tbody>
                ${students.map(student => {
                  const existingStatus = attendanceData.find(a => a.S_ID === student.S_ID)?.status || "";
                  return `
                    <tr>
                      <td>${student.NAME}</td>
                      <td>${student.S_ID}</td>
                      <td>${student.YEAR_GRADE}</td>
                      <td>${student.DEPARTMENT}</td>
                      <td class="status-cell">
                        <select name="status-${student.S_ID}">
                          <option value="출석" ${existingStatus === "출석" ? "selected" : ""}>출석</option>
                          <option value="결석" ${existingStatus === "결석" ? "selected" : ""}>결석</option>
                          <option value="지각" ${existingStatus === "지각" ? "selected" : ""}>지각</option>
                          <option value="공결" ${existingStatus === "공결" ? "selected" : ""}>공결</option>
                        </select>
                      </td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          `;
        } else {
          document.getElementById('details').innerHTML = '학생 정보를 불러오는 중 오류가 발생했습니다.';
        }
      })
      .catch(error => {
        console.error('학생 정보 요청 실패:', error);
        document.getElementById('details').innerHTML = '학생 정보를 불러오는 중 오류가 발생했습니다.';
      });
  } else {
    document.getElementById('details').innerHTML = '강의를 선택해주세요.';
  }
}

async function saveAttendance() {
  const attendanceDate = document.getElementById('attendance-date').value;
  const period = document.getElementById('attendance-period').value; // ✅ 교시 가져오기
  const professorId = localStorage.getItem("studentId");
  const courseCode = document.querySelector('.lecture-select').value.split('-')[0];

  if (!attendanceDate) {
    alert("출결 날짜를 선택해주세요.");
    return;
  }

  try {
    const response = await fetch(`/get-course-id?courseCode=${courseCode}`);
    const data = await response.json();

    if (!data.success) {
      alert("강의 정보를 찾을 수 없습니다.");
      return;
    }

    const courseId = data.courseId;
    console.log("변환된 courseId:", courseId);

    const attendanceData = [];
    document.querySelectorAll(".status-cell select").forEach(select => {
      const studentId = select.name.split('-')[1];
      const status = select.value;
      attendanceData.push({ S_ID: studentId, status });
    });

    const saveResponse = await fetch('/save-attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ professorId, courseId, attendanceDate, period, attendanceData }) // ✅ 교시 추가
    });

    const saveData = await saveResponse.json();
    if (saveData.success) {
      alert("출결 정보가 저장되었습니다.");
    } else {
      alert("출결 저장 중 오류가 발생했습니다.");
    }
  } catch (error) {
    console.error('출결 저장 실패:', error);
    alert("출결 저장 중 오류가 발생했습니다.");
  }
}

// 교수님 전용 강의 추가 폼을 열기
function generatePeriodOptions() {
  let options = '<option value="">선택</option>';
  for (let i = 1; i <= 15; i++) {
    options += `<option value="${i}">${i}</option>`;
  }
  return options;
}

function openCourseApplication() {
  document.querySelector('.content').innerHTML = `
    <form id="courseForm" class="course-form" onsubmit="submitCourseApplication(event)">
      <h1>강의 신청</h1>
      <div class="form-group">
        <label for="courseCode">과목 코드:</label>
        <input type="text" id="courseCode" name="courseCode" required>
      </div>
      <div class="form-group">
        <label for="courseName">과목 이름:</label>
        <input type="text" id="courseName" name="courseName" required>
      </div>
      <div class="form-group">
        <label for="campus">캠퍼스:</label>
        <select id="campus" name="campus" required>
          <option value="서산">서산</option>
          <option value="태안">태안</option>
        </select>
      </div>
      <div class="form-group">
        <label for="educationType">교육 계열:</label>
        <select id="educationType" name="educationType" required>
          <option value="">선택하세요</option>
          <option value="전공">전공</option>
          <option value="교양필수">교양필수</option>
          <option value="교양1영역">교양1영역</option>
          <option value="교양2영역">교양2영역</option>
          <option value="교양3영역">교양3영역</option>
          <option value="본교사이버강좌">본교사이버강좌</option>
        </select>
      </div>
      <div class="form-group">
        <label for="college">학부:</label>
        <input type="text" id="college" name="college" required>
      </div>
      <div class="form-group">
        <label for="department">학과:</label>
        <input type="text" id="department" name="department" required>
      </div>
      <div class="form-group">
        <label for="year">학년:</label>
        <div id="year" name="year[]" class="checkbox-group" required>
          <label><input type="checkbox" name="year[]" value="1"> 1학년</label>
          <label><input type="checkbox" name="year[]" value="2"> 2학년</label>
          <label><input type="checkbox" name="year[]" value="3"> 3학년</label>
          <label><input type="checkbox" name="year[]" value="4"> 4학년</label>
        </div>
      </div>
      <div class="form-group">
        <label for="section">분반:</label>
        <input type="text" id="section" name="section" required>
      </div>
      <div class="form-group">
        <label for="professorID">교수 ID:</label>
        <input type="text" id="professorID" name="professorID" required>
      </div>
      <div class="form-group">
        <label for="maxStudents">제한 인원수:</label>
        <input type="number" id="maxStudents" name="maxStudents" min="1" required>
      </div>
      <div class="form-group">
        <label for="days">강의 시간 (요일):</label>
        <div id="days" name="days[]" class="checkbox-group" required>
          <label><input type="checkbox" name="days[]" value="월"> 월요일</label>
          <label><input type="checkbox" name="days[]" value="화"> 화요일</label>
          <label><input type="checkbox" name="days[]" value="수"> 수요일</label>
          <label><input type="checkbox" name="days[]" value="목"> 목요일</label>
          <label><input type="checkbox" name="days[]" value="금"> 금요일</label>
        </div>
      </div>
      <div class="form-group">
        <div id="timeFields">
          ${['월', '화', '수', '목', '금'].map(day => `
            <div class="time-field" id="time-${day}" style="display: none;">
              <h4>${day}요일 강의 시간</h4>
              <label>시작 교시:
                <select name="startPeriod_${day}">
                  ${generatePeriodOptions()}
                </select>
              </label>
              <label>종료 교시:
                <select name="endPeriod_${day}">
                  ${generatePeriodOptions()}
                </select>
              </label>
            </div>
          `).join('')}
        </div>
      </div>
      <div class="submit-area">
        <button type="submit" class="submit-button">강의 추가</button>
      </div>
    </form>
  `;

  // 요일 선택 시 시간 입력 필드 보이기
  document.getElementById('days').addEventListener('change', function () {
    const selectedDays = Array.from(this.querySelectorAll('input[type="checkbox"]:checked')).map(input => input.value);
    ['월', '화', '수', '목', '금'].forEach(day => {
      document.getElementById(`time-${day}`).style.display = selectedDays.includes(day) ? 'block' : 'none';
    });
  });
}

async function submitCourseApplication(event) {
  event.preventDefault();

  const formData = new FormData(event.target);
  const courseData = {
    courseCode: formData.get('courseCode'),
    courseName: formData.get('courseName'),
    campus: formData.get('campus'),
    educationType: formData.get('educationType'),
    faculty: formData.get('college'),
    department: formData.get('department'),
    year: formData.getAll('year[]').join(','),
    section: formData.get('section'),
    professorID: formData.get('professorID'),
    maxStudents: formData.get('maxStudents'),
    days: formData.getAll('days[]').join(','),
    schedule: {}
  };

  const daysOfWeek = ['월', '화', '수', '목', '금'];
  for (const day of daysOfWeek) {
    const startPeriod = formData.get(`startPeriod_${day}`);
    const endPeriod = formData.get(`endPeriod_${day}`);
    console.log(`DEBUG - ${day}요일: 시작 교시 선택값: ${startPeriod}, 종료 교시 선택값: ${endPeriod}`);
    if (startPeriod && endPeriod) {
      if (Number(startPeriod) > Number(endPeriod)) {
        alert(`${day}요일 강의의 시작 교시는 종료 교시보다 클 수 없습니다.`);
        return;
      }
      courseData.schedule[day] = {
        startPeriod: Number(startPeriod),
        endPeriod: Number(endPeriod)
      };
    }
  }

  console.log("전송 데이터:", courseData);

  try {
    const response = await fetch('/api/course/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(courseData),
    });

    if (response.ok) {
      alert('강의가 성공적으로 추가되었습니다!');
    } else {
      alert('강의 추가 실패. 다시 시도해 주세요.');
    }
  } catch (error) {
    console.error('Error submitting form:', error);
    alert('강의 추가 중 오류가 발생했습니다. 다시 시도해 주세요.');
  }
}

// 강의 시간에 따른 시간 입력 필드 토글
function toggleTimeFields(checkbox) {
  const day = checkbox.value;
  const timeDiv = document.getElementById('time-' + day);
  if (checkbox.checked) {
    timeDiv.style.display = 'block';
  } else {
    timeDiv.style.display = 'none';
  }
}

function updateTodayDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = ('0' + (today.getMonth() + 1)).slice(-2);
  const date = ('0' + today.getDate()).slice(-2);
  const dayNames = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
  const day = dayNames[today.getDay()];
  document.getElementById('today-date').innerText = `${year}년 ${month}월 ${date}일 ${day}`;
}

window.onload = updateTodayDate;

window.onclick = function(event) {
  const modal = document.getElementById('attendanceModal');
  if (event.target === modal) {
    modal.style.display = 'none';
  }
};

function manageGrades() {
  const selectBox = document.querySelector('.lecture-select');
  const selectedValue = selectBox.value;

  if (selectedValue) {
    const [courseCode, section] = selectedValue.split('-');

    console.log(`선택된 강의 코드: ${courseCode}, 분반: ${section}`);

    fetch(`/manage-attendance?courseCode=${courseCode}&section=${section}`)
      .then(response => response.json())
      .then(data => {
        console.log('서버에서 받은 데이터:', data);
        if (data.success) {
          const students = data.students;

          document.getElementById('details').innerHTML = `
            <table>
              <thead>
                <tr>
                  <th>이름</th>
                  <th>학번</th>
                  <th>학년</th>
                  <th>학과</th>
                  <th>출석</th>
                  <th>중간고사</th>
                  <th>기말고사</th>
                  <th>과제</th>
                  <th>합계</th>
                </tr>
              </thead>
              <tbody>
                ${students.map(student => `
                  <tr>
                    <td>${student.NAME}</td>
                    <td>${student.S_ID}</td>
                    <td>${student.YEAR_GRADE}</td>
                    <td>${student.DEPARTMENT}</td>
                    <td><input type="number" placeholder="출석점수" oninput="calculateTotal(this)"></td>
                    <td><input type="number" placeholder="중간고사점수" oninput="calculateTotal(this)"></td>
                    <td><input type="number" placeholder="기말고사점수" oninput="calculateTotal(this)"></td>
                    <td><input type="number" placeholder="과제점수" oninput="calculateTotal(this)"></td>
                    <td class="total-cell">0</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            <div style="text-align: right; margin-top: 10px;">
              <button class="submit-button" onclick="saveGrades()">성적 저장</button>
            </div>
          `;
        } else {
          document.getElementById('details').innerHTML = '학생 정보를 불러오는 중 오류가 발생했습니다.';
        }
      })
      .catch(error => {
        console.error('학생 정보 요청 실패:', error);
        document.getElementById('details').innerHTML = '학생 정보를 불러오는 중 오류가 발생했습니다.';
      });
  } else {
    document.getElementById('details').innerHTML = '강의를 선택해주세요.';
  }

  // 버튼 색상 토글
  document.getElementById('gradesBtn').style.backgroundColor = '#2c4e9c';
  document.getElementById('gradesBtn').style.color = 'white';
  document.getElementById('attendanceBtn').style.backgroundColor = 'white';
  document.getElementById('attendanceBtn').style.color = '#2c4e9c';
}

// ⬇⬇⬇ saveGrades() 함수 따로 정의 ⬇⬇⬇
function saveGrades() {
  const rows = document.querySelectorAll('#details tbody tr');
  const selectBox = document.querySelector('.lecture-select');
  const [courseCode, section] = selectBox.value.split('-');

  const professorId = localStorage.getItem("studentId");

  const payload = [];

  rows.forEach(row => {
    const inputs = row.querySelectorAll('input');
    const totalCell = row.querySelector('.total-cell');
    const studentId = row.children[1].textContent;

    const att = parseInt(inputs[0].value) || 0;
    const midterm = parseInt(inputs[1].value) || 0;
    const finalExam = parseInt(inputs[2].value) || 0;
    const assignment = parseInt(inputs[3].value) || 0;
    const total = parseInt(totalCell.textContent) || 0;

    payload.push({
      att,
      midterm,
      finalExam,
      assignment,
      total,
      courseCode,
      section,
      studentId,
      professorId
    });
  });

  // ✅ 저장 요청 전에도 확인 메시지 띄우기 가능
  alert('성적 저장 요청을 보냅니다...');

  fetch('/submit-achievement', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ grades: payload })
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        alert('성적 저장 완료!');
      } else {
        alert('저장 실패');
      }
    })
    .catch(err => {
      console.error(err);
      alert('서버 오류');
    });
}

function calculateTotal(element) {
  const row = element.closest('tr');
  let total = 0;
  const inputs = row.querySelectorAll('input[type="number"]');
  inputs.forEach(input => {
    total += Number(input.value) || 0;
  });
  row.querySelector('.total-cell').textContent = total;
}

//출석부
function viewRollbook() {
  const selectBox = document.querySelector('.lecture-select');
  const selectedValue = selectBox.value;

  if (!selectedValue) {
    document.getElementById('details').innerHTML = '강의를 선택해주세요.';
    return;
  }

  const [courseCode, section] = selectedValue.split('-');

  fetch(`/manage-attendance?courseCode=${courseCode}&section=${section}`)
    .then(res => res.json())
    .then(data => {
      if (!data.success) {
        document.getElementById('details').innerHTML = '출석부 데이터를 불러오는 데 실패했습니다.';
        return;
      }

      const students = data.students;

      let table = `
        <table>
          <thead>
            <tr>
              <th>이름</th>
              <th>학번</th>
              <th>학과</th>
              ${[...Array(16)].map((_, i) => `<th>${i + 1}주</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${students.map(stu => `
              <tr>
                <td>${stu.NAME}</td>
                <td>${stu.S_ID}</td>
                <td>${stu.DEPARTMENT}</td>
                ${[...Array(16)].map(() => `<td>-</td>`).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;

      document.getElementById('details').innerHTML = table;
    })
    .catch(err => {
      console.error('출석부 조회 오류:', err);
      document.getElementById('details').innerHTML = '출석부 데이터를 불러오는 중 오류가 발생했습니다.';
    });

  // 버튼 색상 상태 초기화
  ['attendanceBtn', 'gradesBtn', 'rollbookBtn'].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.style.backgroundColor = 'white';
      btn.style.color = '#2c4e9c';
    }
  });
  const activeBtn = document.getElementById('rollbookBtn');
  if (activeBtn) {
    activeBtn.style.backgroundColor = '#2c4e9c';
    activeBtn.style.color = 'white';
  }
  highlightSelectedButton('rollbookBtn');
}

function highlightSelectedButton(activeId) {
  const btnIds = ['attendanceBtn', 'gradesBtn', 'rollbookBtn'];
  btnIds.forEach(id => {
    const btn = document.getElementById(id);
    if (btn) {
      if (id === activeId) {
        btn.style.backgroundColor = 'white';
        btn.style.color = '#2c4e9c';
        btn.style.border = '2px solid #2c4e9c';
      } else {
        btn.style.backgroundColor = '#2c4e9c';
        btn.style.color = 'white';
        btn.style.border = '2px solid #2c4e9c';
      }
    }
  });
}






