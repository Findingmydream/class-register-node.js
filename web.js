const express = require('express')
const ejs = require('ejs')
const web = express()
const cors = require('cors')
const bodyParser = require('body-parser')
const db = require('./config/hanseodb')
const port = 4000
var session = require('express-session')

web.set('view engine', 'ejs')
web.set('views', './views')

web.use(express.json());
web.use(cors());
web.use(bodyParser.json())
web.use(bodyParser.urlencoded({extended: true}))
web.use(express.static(__dirname + '/public'))
web.use(session({ secret: 'hanseosugang', cookie: {maxAge: 60000}, resave: true, saveUninitialized: true}))

//로그인인
web.get('/login', (req, res) => {
    res.render('login')
})

web.post('/loginProc', (req, res) => {
  const { studentId, password } = req.body;

  // 학생 테이블에서 조회
  const studentQuery = 'SELECT * FROM student WHERE sid = ? AND password = ?';
  // 교수 테이블에서 조회
  const professorQuery = 'SELECT * FROM professor WHERE pid = ? AND password = ?';

  db.query(studentQuery, [studentId, password], (err, studentResults) => {
      if (err) {
          console.error("DB 오류:", err);
          return res.json({ success: false, message: "서버 오류 발생" });
      }

      if (studentResults.length > 0) {
          // 학생 계정인 경우
          const studentName = studentResults[0].NAME; // 학생 이름 가져오기
          const department = studentResults[0].DEPARTMENT; // 학생 학과 가져오기
		  const Sid = studentResults[0].S_ID; // 학생 학번번 가져오기
         
		  return res.json({
              success: true,
              userType: "student",
              username: studentName, // 이름을 username에 할당
              userdepartment: department,
              userId: Sid,
			  message: "학생 로그인 성공",              
          });
      } else {
          // 학생이 아니라면 교수 테이블도 확인
          db.query(professorQuery, [studentId, password], (err, professorResults) => {
              if (err) {
                  console.error("DB 오류:", err);
                  return res.json({ success: false, message: "서버 오류 발생" });
              }

              if (professorResults.length > 0) {
                  // 교수 계정인 경우
                  const professorName = professorResults[0].NAME; // 교수 이름 가져오기
                  const department = professorResults[0].DEPARTMENT; // 교수 학과 가져오기
				  const Pid = professorResults[0].P_ID; // 교수 학과 가져오기
                  return res.json({
                      success: true,
                      userType: "professor",
                      username: professorName, // 교수 이름을 username에 할당
                      userdepartment: department,
					  userId: Pid,
                      message: "교수 로그인 성공"
                  });
              } else {
                  // 로그인 실패 (학생도 교수도 아님)
                  return res.json({ success: false, message: "아이디 또는 비밀번호가 틀렸습니다" });
              }
          });
      }
  });
});

//학생 수강신청 페이지 과목 조회
web.get('/main', (req, res) => {
  const query = `
    SELECT 
      c.COURSE_CODE, c.COURSE_NAME, c.CAMPUS, c.MAJOR_CATEGORY, c.FACULTY, 
      c.DEPARTMENT, c.YEAR_GRADE, c.CLASS_SECTION, c.P_ID_C, 
      c.MAX_STUDENTS, c.DAY_OF_WEEK, c.S_TIME, c.E_TIME,
      p.NAME AS PROFESSOR_NAME 
    FROM hanseo.course c 
    LEFT JOIN hanseo.professor p ON c.P_ID_C = p.P_ID
    WHERE c.OPEN_STATUS = '개설'
`;

  db.query(query, (err, results) => {
    if (err) {
      console.error("❌ DB 쿼리 오류:", err);
      return res.status(500).send("서버 오류 발생");
    }

    console.log("✅ 조회된 과목 데이터:", results); // 데이터 확인용 출력

    res.render('main', { courseList: results }); // EJS에 넘겨줌
  });
});


web.get('/pmain', (req, res) => {
  const sql = "SELECT COURSE_NAME, COURSE_CODE FROM course";
  db.query(sql, (err, results) => {
      if (err) throw err;
      res.render("pmain", { courses: results }); // EJS 렌더링
  });
});

web.get('/courses', (req, res) => {
  const userType = req.query.userType;
  const professorId = req.query.professorId;

  let sql;
  let values = [];

  if (userType === 'professor') {
    // 교수일 경우, 해당 교수의 강의만 반환
    sql = 'SELECT COURSE_NAME, COURSE_CODE, CLASS_SECTION FROM course WHERE P_ID_C = ?';
    values = [professorId];
  } else {
    // 학생일 경우, 모든 강의를 반환 (필요에 따라 수정)
    sql = 'SELECT COURSE_NAME, COURSE_CODE FROM course';
  }

  db.query(sql, values, (err, results) => {
    if (err) {
      console.error('강의 조회 중 오류 발생:', err);
      return res.status(500).json({ success: false, message: '강의 정보를 불러오는 중 오류 발생' });
    }

    res.json({ success: true, courses: results }); // JSON 반환
  });
});

//교수 사이트 강의를 신청한 학생 불러오기
web.get('/manage-attendance', (req, res) => {
  let { courseCode, section } = req.query;
  console.log('요청받은 courseCode:', courseCode);
  console.log('요청받은 section:', section);  // section도 출력해서 확인

  if (!courseCode || !section) {
    return res.status(400).json({ success: false, message: '강의 코드와 분반이 필요합니다.' });
  }

  // '-' 앞의 값만 사용하도록 변형
  courseCode = courseCode.split('-')[0];
  console.log('변경된 courseCode:', courseCode);

  const sql = `
    SELECT s.S_ID, s.NAME, s.YEAR_GRADE, s.DEPARTMENT
    FROM student s
    JOIN c_r cr ON s.S_ID = cr.S_ID_CR  
    JOIN course c ON cr.COURSE_ID_CR = c.ID
    WHERE c.COURSE_CODE = ? 
    AND c.CLASS_SECTION = ?  -- 분반 추가
    AND cr.STATUS = '신청';
  `;

  db.query(sql, [courseCode, section], (err, results) => {
    if (err) {
      console.error('학생 정보 조회 중 오류 발생:', err);
      return res.status(500).json({ success: false, message: '학생 정보를 불러오는 중 오류 발생' });
    }

    console.log('학생 목록:', results);
    res.json({ success: true, students: results });
  });
});

//출석
web.post("/save-attendance", (req, res) => {
  const { courseId, attendanceData, professorId, attendanceDate, period } = req.body; // ✅ period 받기

  if (!attendanceData || attendanceData.length === 0) {
    return res.status(400).json({ success: false, message: "출결 데이터가 없습니다." });
  }

  const values = attendanceData.map(({ S_ID, status }) => [
    S_ID,
    courseId,
    professorId,
    attendanceDate,
    status,
    period
  ]);

  const sql = `
    INSERT INTO attendance (S_ID_ATT, COURSE_ID_ATT, P_ID_ATT, ATT_TIME, status, PEROID)
    VALUES ? 
    ON DUPLICATE KEY UPDATE 
      status = VALUES(status),
      ATT_TIME = VALUES(ATT_TIME),
      PEROID = VALUES(PEROID)
  `;

  db.query(sql, [values], (err) => {
    if (err) {
      console.error("출결 저장 오류:", err);
      return res.status(500).json({ success: false, message: "출결 데이터를 저장하는 중 오류 발생" });
    }
    res.json({ success: true });
  });
});

web.get("/get-course-id", (req, res) => {
  const { courseCode } = req.query;

  if (!courseCode) {
      return res.status(400).json({ success: false, message: "courseCode가 없습니다." });
  }

  const sql = "SELECT ID FROM course WHERE course_code = ?";
  db.query(sql, [courseCode], (err, results) => {
      if (err) {
          console.error("강의 ID 조회 오류:", err);
          return res.status(500).json({ success: false, message: "강의 ID 조회 중 오류 발생" });
      }

      if (results.length === 0) {
          return res.status(404).json({ success: false, message: "강의 정보를 찾을 수 없습니다." });
      }

      res.json({ success: true, courseId: results[0].ID });
  });
});

web.post('/api/course/add', (req, res) => {
  const {
    courseCode, courseName, campus, educationType, faculty, department, 
    year, section, professorID, maxStudents, days, schedule
  } = req.body;

  // 요일별로 시작시간과 종료시간을 배열로 분리
  let s_time = [];
  let e_time = [];

  ['월', '화', '수', '목', '금'].forEach(day => {
    const startPeriod = schedule[day]?.startPeriod;
    const endPeriod = schedule[day]?.endPeriod;
    if (startPeriod && endPeriod) {
      s_time.push(startPeriod);  // 시작 시간 배열에 추가
      e_time.push(endPeriod);    // 종료 시간 배열에 추가
    }
  });

  const query = `INSERT INTO course (
    COURSE_CODE, COURSE_NAME, CAMPUS, MAJOR_CATEGORY, FACULTY, DEPARTMENT, 
    YEAR_GRADE, CLASS_SECTION, P_ID_C, MAX_STUDENTS, DAY_OF_WEEK, S_TIME, E_TIME
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

  const values = [
    courseCode, courseName, campus, educationType, faculty, department, 
    year, section, professorID, maxStudents, days, JSON.stringify(s_time), JSON.stringify(e_time)
  ];

  db.execute(query, values, (err) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).send('Database error');
    }
    res.status(200).send('Course added successfully');
  });
});

//과목 상태 보내는 문장들
web.get('/enrollments', (req, res) => {
  const studentId = req.query.studentId;  // 클라이언트로부터 학생 ID 받기

  console.log("📌 요청받은 studentId:", studentId);  // ✅ 로그로 확인

  if (!studentId) {
    return res.status(400).json({ success: false, message: '학생 ID가 필요합니다.' });
  }

  const query = `
    SELECT course.COURSE_CODE, course.CLASS_SECTION, c_r.STATUS
    FROM c_r
    JOIN course ON course.ID = c_r.COURSE_ID_CR
    WHERE c_r.S_ID_CR = ?  -- 로그인한 학생에 해당하는 수강신청 상태만 반환
  `;

  db.query(query, [studentId], (err, result) => {
    if (err) {
      console.error("❌ DB 오류:", err);
      return res.status(500).json({ success: false, message: "데이터베이스 오류가 발생했습니다." });
    }

    console.log("📌 받은 studentId:", studentId);  // studentId 값 확인
    console.log("✅ 조회된 데이터:", result);      // 쿼리 결과 확인
    
    if (result.length === 0) {
      console.log("❌ 조회된 데이터가 없습니다.");  // 데이터가 없을 경우
    }

    res.json({
      success: true,
      enrollments: result  // 로그인한 사용자의 수강신청 상태만 반환
    });
  });
});

// 수강 신청 처리
web.post('/enroll', (req, res) => {
    const { studentId, courseCode, section } = req.body;
    
    if (!studentId) {
        return res.status(400).json({ success: false, message: '학생 ID가 필요합니다.' });
    }

    // 우선 해당 과목이 신청된 상태인지를 확인
    const checkQuery = `
        SELECT STATUS FROM c_r 
        WHERE S_ID_CR = ? AND COURSE_ID_CR = (SELECT ID FROM course WHERE COURSE_CODE = ? AND CLASS_SECTION = ?);
    `;

    db.query(checkQuery, [studentId, courseCode, section], (err, result) => {
        if (err) {
            console.error("DB 오류:", err);
            return res.json({ success: false, message: "DB 오류" });
        }

        if (result.length > 0) {
            // 이미 데이터가 존재하면 상태에 따라 처리
            if (result[0].STATUS == '취소') {
                // 상태가 취소이면 업데이트해서 신청으로 바꾼다
                const updateQuery = `
                    UPDATE c_r 
                    SET STATUS = '신청' 
                    WHERE S_ID_CR = ? 
                    AND COURSE_ID_CR = (SELECT ID FROM course WHERE COURSE_CODE = ? AND CLASS_SECTION = ?);
                `;
                db.query(updateQuery, [studentId, courseCode, section], (err, updateResult) => {
                    if (err) {
                        console.error("DB 업데이트 오류:", err);
                        return res.json({ success: false, message: "DB 오류" });
                    }
                    res.json({ success: true });
                });
            } else {
                // 이미 신청된 상태면 추가로 변경할 필요 없음
                res.json({ success: false, message: '이미 수강신청이 되어있습니다.' });
            }
        } else {
            // 해당 과목이 등록되지 않은 경우 새로 추가
            const insertQuery = `
                INSERT INTO c_r (S_ID_CR, COURSE_ID_CR, STATUS)
                VALUES (?, (SELECT ID FROM course WHERE COURSE_CODE = ? AND CLASS_SECTION = ?), '신청');
            `;
            db.query(insertQuery, [studentId, courseCode, section], (err, insertResult) => {
                if (err) {
                    console.error("DB 삽입 오류:", err);
                    return res.json({ success: false, message: "DB 오류" });
                }
                res.json({ success: true });
            });
        }
    });
});

// 수강 취소 처리
web.post("/cancel-enroll", (req, res) => {
  const { studentId, courseCode, section } = req.body;

  const query = `
      UPDATE c_r 
      SET STATUS = '취소' 
      WHERE S_ID_CR = ? 
      AND COURSE_ID_CR = (SELECT ID FROM course WHERE COURSE_CODE = ? AND CLASS_SECTION = ?);
  `;

  db.query(query, [studentId, courseCode, section], (err, result) => {
      if (err) {
          console.error("DB 오류:", err);
          return res.json({ success: false, message: "DB 오류" });
      }
      res.json({ success: true });
  });
});

//장바구니 기능 구현 
web.post('/wishlist/add', (req, res) => {
  const { studentId, courseCode, section } = req.body;

  const insertQuery = `
    INSERT INTO basket (S_ID_BK, COURSE_ID_BK, PRIORITY)
    VALUES (?, (SELECT ID FROM course WHERE COURSE_CODE = ? AND CLASS_SECTION = ?), '희망')
    ON DUPLICATE KEY UPDATE PRIORITY = '희망';
  `;

  db.query(insertQuery, [studentId, courseCode, section], (err, result) => {
    if (err) {
      console.error("DB 오류:", err);
      return res.status(500).json({ success: false, message: "DB 오류" });
    }
    res.json({ success: true });
  });
});

web.post('/wishlist/remove', (req, res) => {
  const { studentId, courseCode, section } = req.body;

  const deleteQuery = `
    DELETE FROM basket 
    WHERE S_ID_BK = ? AND COURSE_ID_BK = (
      SELECT ID FROM course WHERE COURSE_CODE = ? AND CLASS_SECTION = ?
    )
  `;

  db.query(deleteQuery, [studentId, courseCode, section], (err, result) => {
    if (err) {
      console.error("DB 오류:", err);
      return res.status(500).json({ success: false, message: "DB 오류" });
    }
    res.json({ success: true });
  });
});

web.get('/wishlist', (req, res) => {
  const studentId = req.query.studentId;

  const query = `
    SELECT course.COURSE_CODE, course.CLASS_SECTION
    FROM basket
    JOIN course ON basket.COURSE_ID_BK = course.ID
    WHERE basket.S_ID_BK = ? AND basket.PRIORITY = '희망'
  `;

  db.query(query, [studentId], (err, result) => {
    if (err) {
      console.error("DB 오류:", err);
      return res.status(500).json({ success: false, message: "DB 오류" });
    }
    res.json({ success: true, wishlist: result });
  });
});


//성적 입력
web.post('/submit-achievement', async (req, res) => {
  const grades = req.body.grades;

  try {
    for (let g of grades) {
      db.query(
        'SELECT ID FROM course WHERE COURSE_CODE = ? AND CLASS_SECTION = ?',
        [g.courseCode, g.section],
        (err, courseRow) => {
          if (err) return console.error(err);
          if (courseRow.length === 0) return;

          const courseId = courseRow[0].ID;

          db.query(
            `SELECT * FROM achievement WHERE COURSE_ID_ACH = ? AND S_ID_ACH = ? AND P_ID_ACH = ?`,
            [courseId, g.studentId, g.professorId],
            (err, exist) => {
              if (err) return console.error(err);

              if (exist.length > 0) {
                db.query(
                  `UPDATE achievement SET ATT = ?, MIDTERM = ?, FINAL = ?, ASSIGNMENT = ?, TOT = ? 
                   WHERE COURSE_ID_ACH = ? AND S_ID_ACH = ? AND P_ID_ACH = ?`,
                  [g.att, g.midterm, g.finalExam, g.assignment, g.total, courseId, g.studentId, g.professorId],
                  (err) => { if (err) console.error(err); }
                );
              } else {
                db.query(
                  `INSERT INTO achievement (ATT, MIDTERM, FINAL, ASSIGNMENT, TOT, COURSE_ID_ACH, S_ID_ACH, P_ID_ACH)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                  [g.att, g.midterm, g.finalExam, g.assignment, g.total, courseId, g.studentId, g.professorId],
                  (err) => { if (err) console.error(err); }
                );
              }
            }
          );
        }
      );
    }

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
});

//키워드 조회
web.get('/search-courses', (req, res) => {
  const keyword = `%${req.query.keyword}%`;

  const sql = `
    SELECT 
      c.COURSE_CODE, c.COURSE_NAME, c.CAMPUS, c.MAJOR_CATEGORY, c.FACULTY, 
      c.DEPARTMENT, c.YEAR_GRADE, c.CLASS_SECTION, c.P_ID_C, 
      c.MAX_STUDENTS, c.DAY_OF_WEEK, c.S_TIME, c.E_TIME,
      p.NAME AS PROFESSOR_NAME 
    FROM hanseo.course c 
    LEFT JOIN hanseo.professor p ON c.P_ID_C = p.P_ID
    WHERE c.OPEN_STATUS = '개설'
      AND (c.COURSE_NAME LIKE ? OR c.COURSE_CODE LIKE ?)
  `;

  db.query(sql, [keyword, keyword], (err, results) => {
    if (err) {
      console.error("검색 쿼리 오류:", err);
      return res.status(500).json({ success: false, message: 'DB 오류' });
    }

    res.json({ success: true, courses: results });
  });
});

//서버 열어주는 코드
web.listen(port, '0.0.0.0', () => {
    console.log(`서버가 실행되었습니다. 접속 주소: http://<EC2_PUBLIC_IP>:${port}/login`);
})

