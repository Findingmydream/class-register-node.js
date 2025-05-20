document.addEventListener("DOMContentLoaded", function() {
    // 탭 전환 기능
    const tabButtons = document.querySelectorAll(".tab-btn");
    const tabContents = document.querySelectorAll(".tab-content");

    tabButtons.forEach(button => {
        button.addEventListener("click", function() {
            tabButtons.forEach(btn => btn.classList.remove("active"));
            tabContents.forEach(tab => tab.classList.remove("active"));

            this.classList.add("active");
            document.getElementById(this.dataset.tab).classList.add("active");
        });
    });

   // 페이지 로드 시 사용자 정보 표시
    const username = localStorage.getItem("username");
    const studentId = localStorage.getItem("studentId");

    if (username && studentId) {
        document.getElementById("userDisplay").textContent = `${username}(${studentId}) | 항공소프트웨어공학과`;
    } else {
        document.getElementById("userDisplay").textContent = "로그인 정보 없음";
    }
    
    // 시간표 생성
    generateTimetable();
});

/*
//여기는 필요시 지워야함
// 개설교과목 조회 버튼 클릭 시 초기화 방지
document.getElementById("courseSearchBtn").addEventListener("DOMContentLoaded", function(event) {
    event.preventDefault(); // 기본 동작 막기

    // 선택한 필터 값 가져오기
    const department = document.getElementById("departmentSelect").value;
    const general = document.getElementById("generalSelect").value;
    const year = document.getElementById("yearSelect").value;

    console.log("개설 교과목 조회:", department, general, year);

    // TODO: 여기에 개설교과목 필터링 기능 추가
    filterCourses(department, general, year);
});
*/

// 필터링 함수 예제 (수정 가능)
function filterCourses(department, general, year) {
    const rows = document.querySelectorAll("#course-list tr");
    rows.forEach(row => {
        const courseDepartment = row.cells[2].textContent; // 학과명 (예시)
        const courseYear = row.cells[3].textContent; // 학년

        if (
            (department === "학과(학부)" || courseDepartment.includes(department)) &&
            (year === "학년" || courseYear.includes(year))
        ) {
            row.style.display = "";
        } else {
            row.style.display = "none";
        }   
    });
}

// 키워드 조회 버튼 클릭 시 초기화 방지 처리
document.querySelector("#courses .search-bar button[type='button']").addEventListener('click', function() {
    const keyword = document.getElementById("keywordInput").value.trim();
    searchCoursesByKeyword(keyword);
});


function searchByKeyword(keyword) {
    alert(`키워드 조회: ${keyword}`);
}

function handleKeywordSearch() {
    const keywordInput = document.getElementById("keywordInput");
    const keyword = keywordInput.value.trim();

    if (keyword === "") {
        alert("키워드를 입력하세요.");
        return;
    }

    // 여기서 검색 로직 구현 (데이터 조회 및 필터링 등)
    console.log("검색어:", keyword);

    // 예: keyword로 검색 기능 추가
    searchByKeyword(keyword);
}

document.querySelector(".search-bar button").addEventListener("click", handleKeywordSearch);
//여기까지 추가 일단

// 시간표 생성: 9:00부터 30분 단위로 18개 행 (0교시 ~ 17교시)
function generateTimetable() {
    const tbody = document.querySelector("#timetable tbody");
    tbody.innerHTML = "";
    const startHour = 9;
    for (let period = 0; period < 18; period++) {
        const totalMinutes = period * 30;
        const hour = startHour + Math.floor(totalMinutes / 60);
        const minute = totalMinutes % 60;
        const endTotal = totalMinutes + 30;
        const endHour = startHour + Math.floor(endTotal / 60);
        const endMinute = endTotal % 60;
        const formatTime = (h, m) => `${h}:${m.toString().padStart(2, '0')}`;
        const timeLabel = `${formatTime(hour, minute)} ~ ${formatTime(endHour, endMinute)}`;
        const periodLabel = `${period}교시`; //0교시부터 시작작

        const row = document.createElement("tr");                                                                                                                                                            
        const timeCell = document.createElement("td");
        // 교시 번호와 시간 정보를 두 줄로 표시
        timeCell.innerHTML = `<div>${periodLabel}</div><div>${timeLabel}</div>`;
        row.appendChild(timeCell);
        // 월~금 (5일)
        for (let i = 0; i < 5; i++) {
            const cell = document.createElement("td");
            cell.textContent = "";
            row.appendChild(cell);
        }
        tbody.appendChild(row);
    }
}

function saveWishlist() {
    const wishlistList = document.getElementById("wishlist-list");
    const wishlistRows = wishlistList.querySelectorAll("tr");
    let wishlistData = [];
    wishlistRows.forEach(row => {
      const code = row.getAttribute("data-code") || row.getAttribute("data-unique-id").split("_")[0];
      const section = row.getAttribute("data-section") || row.getAttribute("data-unique-id").split("_")[1];
      wishlistData.push({ code, section });
    });
    localStorage.setItem("wishlist", JSON.stringify(wishlistData));
  }
  
  // 로컬 스토리지에 저장된 위시리스트를 로드하는 함수
  function loadWishlist() {
    const wishlistData = JSON.parse(localStorage.getItem("wishlist") || "[]");
    const wishlistList = document.getElementById("wishlist-list");
    wishlistList.innerHTML = ""; // 기존 내용 초기화
    wishlistData.forEach(item => {
      // 개설과목 탭에서 해당 과목 행을 찾음
      const row = document.querySelector(`#course-list tr[data-code="${item.code}"][data-section="${item.section}"]`);
      if (row) {
        const newRow = row.cloneNode(true);
        newRow.setAttribute("data-unique-id", item.code + "_" + item.section);
        const wishlistBtn = newRow.querySelector(".wishlist-btn");
        wishlistBtn.textContent = "♥";
        wishlistBtn.classList.add("active");
        wishlistBtn.setAttribute("onclick", "removeFromWishlist(this)");
        wishlistList.appendChild(newRow);
        
        // 원본 테이블의 희망 버튼 업데이트
        const origBtn = row.querySelector(".wishlist-btn");
        if (origBtn) {
          origBtn.textContent = "♥";
          origBtn.classList.add("active");
        }
      }
    });
  }
  
// wishlist에 과목 추가 함수
function addToWishlist(button) {
    const row = button.closest("tr");
    const code = row.getAttribute("data-code");
    const section = row.getAttribute("data-section");
    const uniqueId = code + "_" + section;
    const wishlistList = document.getElementById("wishlist-list");

    if (wishlistList.querySelector(`tr[data-unique-id="${uniqueId}"]`)) {
        alert("이미 희망과목에 등록되어 있습니다.");
        return;
    }

    const newRow = row.cloneNode(true);
    newRow.setAttribute("data-unique-id", uniqueId);
    const wishlistBtn = newRow.querySelector(".wishlist-btn");
    wishlistBtn.textContent = "♥";
    wishlistBtn.classList.add("active");
    wishlistBtn.setAttribute("onclick", "removeFromWishlist(this)");
    wishlistList.appendChild(newRow);

    // 원본 버튼 업데이트
    button.textContent = "♥";
    button.classList.add("active");

    saveWishlist();
}

// wishlist에서 과목 제거 함수
function removeFromWishlist(button) {
    const row = button.closest("tr");
    row.parentNode.removeChild(row);

    const uniqueId = row.getAttribute("data-unique-id");
    const [code, section] = uniqueId.split("_");
    const origRow = document.querySelector(`#course-list tr[data-code="${code}"][data-section="${section}"]`);
    if (origRow) {
      const origBtn = origRow.querySelector(".wishlist-btn");
      origBtn.textContent = "♡";
      origBtn.classList.remove("active");
    }

    saveWishlist();

}

// 페이지 로드 시 로컬 스토리지에 저장된 위시리스트를 불러오기
document.addEventListener("DOMContentLoaded", function() {
    // 기존의 초기화 코드 이후에 실행
    loadWishlist();
  });

// 로그아웃 함수
function logout() {
    localStorage.removeItem("username");
    localStorage.removeItem("studentId");
    alert('로그아웃 되었습니다.');
    window.location.href = "/login";
}

/*
// 신청 체크박스 변경 시 시간표에 과목 추가 또는 제거
function toggleCourseConfirmation(checkbox) {
    const row = checkbox.closest("tr");
    const courseName = row.cells[3].textContent;
    const scheduleInfo = row.cells[9].textContent; // 예: "화2,3,4,5"
    
    if (checkbox.checked) {
        addCourseToTimetable(scheduleInfo, courseName);
    } else {
        removeCourseFromTimetable(scheduleInfo, courseName);
    }
}
    */

// 요일 문자 -> 시간표 열 인덱스 매핑 (시간 열이 0번째, 월~금은 1~5번째)
const dayMapping = {
    "월": 1,
    "화": 2,
    "수": 3,
    "목": 4,
    "금": 5
};

function addCourseToTimetable(scheduleInfo, courseName) {
    const parts = scheduleInfo.split("/");
    parts.forEach(part => {
        part = part.trim();
        if (part.length === 0) return;
        const day = part.charAt(0);
        const periods = part.slice(1).split(",").map(s => s.trim());
        const colIndex = dayMapping[day];
        if (!colIndex) return;
        periods.forEach(p => {
            const periodNum = parseInt(p, 10);
            if (isNaN(periodNum)) return;
            const tbody = document.querySelector("#timetable tbody");
            const row = tbody.children[periodNum];
            if (!row) return;
            const cell = row.children[colIndex];
            if (cell.textContent) {
                cell.textContent += `, ${courseName}`;
            } else {
                cell.textContent = courseName;
            }
        });
    });
}

function removeCourseFromTimetable(scheduleInfo, courseName) {
    const parts = scheduleInfo.split("/");
    parts.forEach(part => {
        part = part.trim();
        if (part.length === 0) return;
        const day = part.charAt(0);
        const periods = part.slice(1).split(",").map(s => s.trim());
        const colIndex = dayMapping[day];
        if (!colIndex) return;
        periods.forEach(p => {
            const periodNum = parseInt(p, 10);
            if (isNaN(periodNum)) return;
            const tbody = document.querySelector("#timetable tbody");
            const row = tbody.children[periodNum];
            if (!row) return;
            const cell = row.children[colIndex];
            if (cell.textContent === courseName) {
                cell.textContent = "";
            } else {
                const courses = cell.textContent.split(",").map(s => s.trim()).filter(name => name !== courseName);
                cell.textContent = courses.join(", ");
            }
        });
    });
}

/*웅 지울게~~
//이것도 필요시 지워
// 신청 체크박스 변경 시 호출되는 함수
function toggleCourseConfirmation(checkbox) {
    const row = checkbox.closest("tr");
    const courseName = row.cells[3].textContent;
    const scheduleInfo = row.cells[9].textContent; 

    // row가 속한 tbody id를 통해 어느 탭인지 판단
    const tableId = row.closest("tbody").id;
    let code = "";
    let section = "";
    if (tableId === "course-list") {
        code = row.getAttribute("data-code");
        section = row.getAttribute("data-section") || "";
    } else if (tableId === "wishlist-list") {
        const uniqueId = row.getAttribute("data-unique-id");
        if (uniqueId) {
            [code, section] = uniqueId.split("_");
        }
    }

    if (checkbox.checked) {
        // 시간표에 추가 시도
        // 만약 충돌이 있다면 addCourseToTimetable 내부에서 alert 후 아무 작업도 하지 않으므로
        // 이 경우에도 체크박스 상태를 동기화
        addCourseToTimetable(scheduleInfo, courseName);
        updateCorrespondingCheckbox(code, section, true);
    } else {
        removeCourseFromTimetable(scheduleInfo, courseName);
        updateCorrespondingCheckbox(code, section, false);
    }
}*/

// 페이지 로드 시 수강신청 상태를 가져와 체크박스 상태 업데이트
document.addEventListener("DOMContentLoaded", function () {
    const studentId = localStorage.getItem("studentId");

    if (!studentId) {
        alert("로그인된 사용자가 아닙니다.");
        return;
    }

    // 서버에서 수강신청 상태 가져오기
    fetch(`/enrollments?studentId=${studentId}`)
        .then(response => response.json())
        .then(data => {
            console.log("📌 서버 응답 데이터:", data);

            if (data.success) {
                const enrollments = data.enrollments;

                // 수강신청 상태를 로컬 저장소에 저장
                const enrollmentStatus = {};
                enrollments.forEach(enrollment => {
                    const key = `${enrollment.COURSE_CODE}-${enrollment.CLASS_SECTION}`;
                    enrollmentStatus[key] = enrollment.STATUS;
                });

                localStorage.setItem("enrollmentStatus", JSON.stringify(enrollmentStatus));

                // 체크박스 상태 업데이트
                updateCheckboxes();
            } else {
                alert("수강신청 상태를 가져오는 데 실패했습니다.");
            }
        })
        .catch(error => {
            console.error("네트워크 오류 발생:", error);
            alert("네트워크 오류가 발생했습니다.");
        });
});

function updateCheckboxes() {
    const enrollmentStatus = JSON.parse(localStorage.getItem("enrollmentStatus") || "{}");

    document.querySelectorAll("#course-list tr").forEach(row => {
        const courseCode = row.getAttribute("data-code");
        const section = row.getAttribute("data-section");

        const key = `${courseCode}-${section}`;
        const checkbox = row.querySelector("input[type='checkbox']");

        if (checkbox) {
            console.log(`📌 체크박스 업데이트: ${key} → ${enrollmentStatus[key]}`); // 확인용 로그
            checkbox.checked = enrollmentStatus[key] === "신청"; // 로컬 상태에 맞춰 체크박스 업데이트
        }
    });

    console.log("✅ 체크박스 상태 업데이트 완료!");
}

document.addEventListener("DOMContentLoaded", function () {
    // 페이지 로드 시 수강신청 상태 업데이트
    updateCheckboxes();
});

// 신청/취소 시 실행되는 함수
function toggleCourseConfirmation(checkbox) {
    const row = checkbox.closest("tr");
    const courseCode = row.dataset.code;
    const section = row.dataset.section;
    const courseName = row.cells[3].textContent;

    // 신청 상태 확인
    if (checkbox.checked) {
        enrollCourse(courseCode, section, courseName);  // 수강 신청
    } else {
        cancelEnrollment(courseCode, section, courseName);  // 수강 취소
    }
}


// 수강 신청
function enrollCourse(courseCode, section, courseName) {
    const studentId = localStorage.getItem("studentId");  // localStorage에서 학생 ID 가져오기

    if (!studentId) {
        alert("로그인된 사용자가 아닙니다. 다시 로그인해주세요.");
        return;
    }
    
    // 서버에 수강신청을 요청하는 부분
    fetch('/enroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            studentId,
            courseCode,
            section
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert(`${courseName} 수강신청이 완료되었습니다.`);
        } else {
            alert(`${courseName} 수강신청에 실패했습니다.`);
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert("네트워크 오류가 발생했습니다.");
    });
}

// 수강 취소
function cancelEnrollment(courseCode, section, courseName) {
    const studentId = localStorage.getItem("studentId");  // localStorage에서 학생 ID 가져오기

    if (!studentId) {
        alert("로그인된 사용자가 아닙니다. 다시 로그인해주세요.");
        return;
    }

    // 수강 취소 요청을 서버로 보내는 부분
    fetch('/cancel-enroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            studentId,
            courseCode,
            section
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert(`${courseName} 수강 취소가 완료되었습니다.`);
        } else {
            alert("수강 취소에 실패했습니다.");
        }
    })
    .catch(error => console.error("Error:", error));
}

function updateLocalStorage(courseCode, section, status) {
    const enrollmentStatus = JSON.parse(localStorage.getItem("enrollmentStatus") || '{}');
    enrollmentStatus[`${courseCode}-${section}`] = status;
    localStorage.setItem("enrollmentStatus", JSON.stringify(enrollmentStatus));
}

/*
// 두 탭(개설과목, 희망과목)의 해당 과목 체크박스 상태를 동기화하는 함수
function updateCorrespondingCheckbox(code, section, isChecked) {
    
    // 개설과목 탭 업데이트
    const courseRow = document.querySelector(`#course-list tr[data-code="${code}"][data-section="${section}"]`);
    if (courseRow) {
        const chk = courseRow.querySelector("input[type='checkbox']");
        if (chk) {
            chk.checked = isChecked;
        }
    }
    
    // 희망과목 탭 업데이트
    const wishlistRow = document.querySelector(`#wishlist-list tr[data-unique-id="${code}_${section}"]`);
    if (wishlistRow) {
        const chk = wishlistRow.querySelector("input[type='checkbox']");
        if (chk) {
            chk.checked = isChecked;
        }
    }
}
*/

document.addEventListener("DOMContentLoaded", function () {
    const studentId = localStorage.getItem("studentId"); // localStorage에서 studentId 가져옴

    if (!studentId) {
        alert("학생 정보가 없습니다. 다시 로그인하세요.");
        window.location.href = "/login"; // 로그인 페이지로 이동
        return;
    }

    fetch(`/main?studentId=${studentId}`)
        .then(response => response.text()) // JSON이 아니라 EJS 렌더링된 HTML이므로 text() 사용
        .then(html => {
            document.getElementById("content-area").innerHTML = html; // 특정 부분만 업데이트
        })
        .catch(error => console.error("❌ 데이터 로드 실패:", error));
});

