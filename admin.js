
const API = "https://grade12-exam-backend.onrender.com";

let adminToken = sessionStorage.getItem("adminToken") || "";

const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");

loginForm.addEventListener("submit", async function(e) {
  e.preventDefault();

  message.textContent = "Logging in...";

  try {
    const response = await fetch(API + "/api/admin/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        username: document.getElementById("username").value,
        password: document.getElementById("password").value
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Login failed");
    }

    adminToken = data.token;
    sessionStorage.setItem("adminToken", adminToken);

    showDashboard();

  } catch (error) {
    message.textContent = error.message;
  }
});

function showDashboard() {
  document.getElementById("loginSection").style.display = "none";
  document.getElementById("dashboard").style.display = "block";
}

function logout() {
  sessionStorage.removeItem("adminToken");
  location.reload();
}

let allStudentRecords = [];

async function loadStudents() {
  const list = document.getElementById("studentsList");
  list.textContent = "Loading students...";

  try {
    const response = await fetch(API + "/api/admin/students", {
      headers: {
        "Authorization": "Bearer " + adminToken
      }
    });

    const students = await response.json();

    if (!response.ok) {
      throw new Error(students.message || "Could not load students");
    }

    allStudentRecords = students;
const select = document.getElementById("resetStudentSelect");

select.innerHTML = '<option value="">Select Student</option>';

allStudentRecords.forEach(student => {
  const option = document.createElement("option");
  option.value = student.id;
  option.textContent =
    student.student_id + " - " + student.full_name;
  select.appendChild(option);
});
    document.getElementById("totalStudents").textContent =
      students.length;

    displayStudents(allStudents = students);

  } catch (error) {
    list.textContent = error.message;
  }
}

function displayStudents(students) {
  const list = document.getElementById("studentsList");
  list.innerHTML = "";

  students.forEach(student => {
    const card = document.createElement("div");
    card.className = "card";

    const name = document.createElement("p");
    name.textContent = "Name: " + student.full_name;

    const id = document.createElement("p");
    id.textContent = "Student ID: " + student.student_id;

    const email = document.createElement("p");
    email.textContent = "Email: " + (student.email || "N/A");

    const editButton = document.createElement("button");
    editButton.textContent = "Edit Student";

    editButton.onclick = () => {
      editStudent(student);
    };const deleteButton = document.createElement("button");
deleteButton.textContent = "Delete Student";

deleteButton.onclick = () => {
  deleteStudent(student);
};

card.appendChild(deleteButton);

    card.append(name, id, email, editButton);
    list.appendChild(card);
  });

  if (students.length === 0) {
    list.textContent = "No students found.";
  }
}

async function editStudent(student) {
  const newName = prompt("Enter new student name:", student.full_name);
  if (newName === null) return;

  const newEmail = prompt("Enter new email:", student.email || "");
  if (newEmail === null) return;

  if (!newName.trim()) {
    alert("Student name is required.");
    return;
  }

  try {
    const response = await fetch(
      API + "/api/admin/students/" + student.id,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + adminToken
        },
        body: JSON.stringify({
          full_name: newName.trim(),
          email: newEmail.trim()
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Update failed");
    }

    alert("Student updated successfully!");
    loadStudents();

  } catch (error) {
    alert(error.message);
  }
}
function searchStudents() {
  const search = document
    .getElementById("studentSearch")
    .value.toLowerCase().trim();

  const filtered = allStudentRecords.filter(student =>
    String(student.student_id || "").toLowerCase().includes(search) ||
    String(student.full_name || "").toLowerCase().includes(search) ||
    String(student.email || "").toLowerCase().includes(search)
  );

  displayStudents(filtered);
}



async function loadExams() {
  const list = document.getElementById("examsList");
  list.textContent = "Loading exams...";

  try {
    const response = await fetch(API + "/api/admin/exams", {
      headers: {
        "Authorization": "Bearer " + adminToken
      }
    });

    const exams = await response.json();

    if (!response.ok) {
      throw new Error(exams.message || "Could not load exams");
    }

    list.innerHTML = "";

  const examSelect = document.getElementById("questionExam");
const bulkExamSelect = document.getElementById("bulkExamSelect");
const multiQuestionExam =
  document.getElementById("multiQuestionExam");
   const manageQuestionExam =
  document.getElementById("manageQuestionExam"); 
   const resetExamSelect =
  document.getElementById("resetExamSelect"); 
examSelect.innerHTML =
  '<option value="">Select Exam</option>';
manageQuestionExam.innerHTML =
  '<option value="">Select Exam</option>';
    resetExamSelect.innerHTML =
  '<option value="">Select Exam</option>';
bulkExamSelect.innerHTML =
  '<option value="">Select Exam</option>';
    examSelect.innerHTML =
      '<option value="">Select Exam</option>';
multiQuestionExam.innerHTML =
  '<option value="">Select Exam</option>';
    const count = document.createElement("h3");
    count.textContent = "Total Exams: " + exams.length;
    list.appendChild(count);

    exams.forEach(exam => {
      const option = document.createElement("option");
      option.value = exam.id;
      option.textContent = exam.title;
      examSelect.appendChild(option);
      const bulkOption = document.createElement("option");
bulkOption.value = exam.id;
bulkOption.textContent = exam.title;
bulkExamSelect.appendChild(bulkOption);
const multiOption = document.createElement("option");
multiOption.value = exam.id;
multiOption.textContent = exam.title;
multiQuestionExam.appendChild(multiOption);
      const manageOption = document.createElement("option");
manageOption.value = exam.id;
manageOption.textContent = exam.title;
manageQuestionExam.appendChild(manageOption);
      const resetOption = document.createElement("option");
resetOption.value = exam.id;
resetOption.textContent = exam.title;
resetExamSelect.appendChild(resetOption);
      const card = document.createElement("div");
      card.className = "card";

      const title = document.createElement("h3");
      title.textContent = exam.title;

      const status = document.createElement("p");
      status.textContent = exam.is_published
        ? "Status: Published"
        : "Status: Unpublished";

      const button = document.createElement("button");
      button.textContent = exam.is_published
        ? "Unpublish Exam"
        : "Publish Exam";

      button.onclick = () => toggleExamPublish(
        exam.id,
        !exam.is_published
      );

      const resultStatus = document.createElement("p");

resultStatus.textContent = exam.results_published
  ? "Results: Published"
  : "Results: Unpublished";

const resultButton = document.createElement("button");

resultButton.textContent = exam.results_published
  ? "Unpublish Results"
  : "Publish Results";

resultButton.onclick = () => toggleResultsPublish(
  exam.id,
  !exam.results_published
);

const editButton = document.createElement("button");
editButton.textContent = "Edit Exam";
editButton.onclick = () => editExam(exam);

const deleteButton = document.createElement("button");
deleteButton.textContent = "Delete Exam";
deleteButton.onclick = () => deleteExam(exam.id);

card.append(
  title,
  status,
  button,
  resultStatus,
  resultButton,
  editButton,
  deleteButton
);

list.appendChild(card);
    });

  } catch (error) {
    list.textContent = error.message;
  }
}
async function toggleResultsPublish(examId, publish) {
  try {
    const response = await fetch(
      API + "/api/admin/exams/" + examId + "/results-status",
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + adminToken
        },
        body: JSON.stringify({
          results_published: publish
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Update failed");
    }

    alert(data.message);
    loadExams();

  } catch (error) {
    alert(error.message);
  }
}

function showCreateExam() {
  const form = document.getElementById("createExamForm");

  form.style.display =
    form.style.display === "none" ? "block" : "none";
}
document.getElementById("examForm").addEventListener("submit", async function(e) {
  e.preventDefault();

  const message = document.getElementById("examMessage");
  message.textContent = "Saving exam...";

  try {
    const response = await fetch(API + "/api/admin/exams", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + adminToken
      },
      body: JSON.stringify({
        title: document.getElementById("examTitle").value,
        course_name: document.getElementById("courseName").value,
        duration_minutes: Number(document.getElementById("examDuration").value)
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not save exam");
    }

    message.textContent = "Exam created successfully!";
    document.getElementById("examForm").reset();
    loadExams();

  } catch (error) {
    message.textContent = error.message;
  }
});
document.getElementById("questionForm").addEventListener("submit", async function(e) {
  e.preventDefault();

  const message = document.getElementById("questionMessage");
  message.textContent = "Saving question...";

  try {
    const response = await fetch(API + "/api/admin/questions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + adminToken
      },
      body: JSON.stringify({
        exam_id: document.getElementById("questionExam").value,
        question_text: document.getElementById("questionText").value,
        option_a: document.getElementById("optionA").value,
        option_b: document.getElementById("optionB").value,
        option_c: document.getElementById("optionC").value,
        option_d: document.getElementById("optionD").value,
        correct_answer: document.getElementById("correctAnswer").value,
        marks: Number(document.getElementById("questionMarks").value)
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not save question");
    }

    message.textContent = "Question saved successfully!";
    document.getElementById("questionForm").reset();

  } catch (error) {
    message.textContent = error.message;
  }
});

async function loadResults() {
  const list = document.getElementById("resultsList");
  list.textContent = "Loading results...";

  try {
    const response = await fetch(API + "/api/admin/results", {
      headers: {
        "Authorization": "Bearer " + adminToken
      }
    });

    const results = await response.json();

    if (!response.ok) {
      throw new Error(results.message || "Could not load results");
    }

    list.innerHTML = "";

    if (!results.length) {
      list.textContent = "No exam results available.";
      return;
    }

    const heading = document.createElement("h3");
    heading.textContent = "Total Results: " + results.length;
    list.appendChild(heading);

    // Group results by student
    const studentGroups = {};

    results.forEach(result => {
      const studentKey = result.student_id;

      if (!studentGroups[studentKey]) {
        studentGroups[studentKey] = {
          student: result.students || {},
          results: []
        };
      }

      studentGroups[studentKey].results.push(result);
    });

    // Create one report card per student
    Object.values(studentGroups).forEach(group => {
      const card = document.createElement("div");
      card.className = "admin-report-card";

      const school = document.createElement("h2");
      school.textContent = "BURQA SECONDARY SCHOOL";
      school.className = "report-school";

      const title = document.createElement("h3");
      title.textContent = "OFFICIAL STUDENT REPORT CARD";
      title.className = "report-title";

      const info = document.createElement("div");
      info.className = "report-student-info";

      const infoTitle = document.createElement("h3");
      infoTitle.textContent = "Student Information";

      const studentId = document.createElement("p");
      studentId.textContent =
        "Student ID: " + (group.student.student_id || "N/A");

      const studentName = document.createElement("p");
      studentName.textContent =
        "Name: " + (group.student.full_name || "Unknown");

      const email = document.createElement("p");
      email.textContent =
        "Email: " + (group.student.email || "Not available");

      info.append(infoTitle, studentId, studentName, email);

      const subjectHeading = document.createElement("h3");
      subjectHeading.textContent = "Subject Results";

      const table = document.createElement("table");
      table.className = "report-results-table";

      const thead = document.createElement("thead");
      const headerRow = document.createElement("tr");

      ["Subject", "Exam", "Score"].forEach(text => {
        const th = document.createElement("th");
        th.textContent = text;
        headerRow.appendChild(th);
      });

      thead.appendChild(headerRow);
      table.appendChild(thead);

      const tbody = document.createElement("tbody");

      let totalScore = 0;
      let totalMarks = 0;

      group.results.forEach(result => {
        const row = document.createElement("tr");

        const subjectCell = document.createElement("td");
        subjectCell.textContent =
          result.exams?.course_name || "Not available";

        const examCell = document.createElement("td");
        examCell.textContent =
          result.exams?.title || "Exam";

        const scoreCell = document.createElement("td");
        scoreCell.textContent =
          result.score + "/" + result.total_marks;

        row.append(subjectCell, examCell, scoreCell);
        tbody.appendChild(row);

        totalScore += Number(result.score) || 0;
        totalMarks += Number(result.total_marks) || 0;
      });

      table.appendChild(tbody);

      const average = totalMarks > 0
        ? ((totalScore / totalMarks) * 100).toFixed(2)
        : "0.00";

      const total = document.createElement("h3");
      total.textContent =
        "Total Score: " + totalScore + "/" + totalMarks;

      const averageText = document.createElement("h3");
      averageText.textContent = "Average: " + average + "%";

      card.append(
        school,
        title,
        info,
        subjectHeading,
        table,
        total,
        averageText
      );

      list.appendChild(card);
    });

  } catch (error) {
    list.textContent = error.message;
  }
}




function parseCSVLine(line) {
  const values = [];
  let value = "";
  let insideQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (insideQuotes && line[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === "," && !insideQuotes) {
      values.push(value.trim());
      value = "";
    } else {
      value += char;
    }
  }

  values.push(value.trim());
  return values;
}

async function uploadBulkQuestions() {
  const examId =
    document.getElementById("bulkExamSelect").value;

  const file =
    document.getElementById("questionsCSV").files[0];

  const message =
    document.getElementById("bulkMessage");

  if (!examId || !file) {
    message.textContent = "Select exam and CSV file.";
    return;
  }

  try {
    const text = await file.text();

    const lines = text.trim().split(/\r?\n/);

    if (lines.length < 2 || lines.length > 101) {
      throw new Error("CSV must contain 1 to 100 questions.");
    }

    const questions = lines.slice(1).map(line => {
      const values = parseCSVLine(line);

      if (values.length !== 7) {
        throw new Error("CSV column format is incorrect.");
      }

      return {
        exam_id: examId,
        question_text: values[0],
        option_a: values[1],
        option_b: values[2],
        option_c: values[3],
        option_d: values[4],
        correct_answer: values[5].toUpperCase(),
        marks: Number(values[6])
      };
    });

    if (questions.some(q =>
      !q.question_text ||
      !q.option_a ||
      !q.option_b ||
      !q.option_c ||
      !q.option_d ||
      !["A", "B", "C", "D"].includes(q.correct_answer) ||
      !Number.isInteger(q.marks) ||
      q.marks < 1
    )) {
      throw new Error("Check your question data and correct answers.");
    }

    const response = await fetch(
      API + "/api/admin/questions/bulk",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + adminToken
        },
        body: JSON.stringify({ questions })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Upload failed");
    }

    message.textContent =
      result.count + " questions uploaded successfully!";

    document.getElementById("questionsCSV").value = "";

  } catch (error) {
    message.textContent = error.message;
  }
}

async function toggleExamPublish(examId, publishStatus) {
  try {
    const response = await fetch(
      API + "/api/admin/exams/" + encodeURIComponent(examId) + "/publish",
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + adminToken
        },
        body: JSON.stringify({
          is_published: publishStatus
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not update exam");
    }

    alert(data.message || "Exam status updated successfully!");
    loadExams();

  } catch (error) {
    alert(error.message);
  }
}
async function exportResultsCSV() {
  try {
    const response = await fetch(API + "/api/admin/results", {
      headers: {
        "Authorization": "Bearer " + adminToken
      }
    });

    const results = await response.json();

    if (!response.ok) {
      throw new Error("Could not load results");
    }

    const headers = [
      "Student ID",
      "Student Name",
      "Email",
      "Exam",
      "Score",
      "Total Marks",
      "Submitted Date"
    ];

    const rows = results.map(result => [
      result.students?.student_id || "",
      result.students?.full_name || "",
      result.students?.email || "",
      result.exams?.title || "",
      result.score,
      result.total_marks,
      result.submitted_at
    ]);

    const csv = [headers, ...rows]
      .map(row => row.map(value =>
        '"' + String(value ?? "").replace(/"/g, '""') + '"'
      ).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "Exam_Results.csv";
    link.click();

    URL.revokeObjectURL(url);

  } catch (error) {
    alert(error.message);
  }
}
async function exportStudentsCSV() {
  try {
    const response = await fetch(API + "/api/admin/students", {
      headers: {
        "Authorization": "Bearer " + adminToken
      }
    });

    const students = await response.json();

    if (!response.ok) {
      throw new Error(students.message || "Export failed");
    }

    const headers = [
      "Student ID",
      "Full Name",
      "Email"
    ];

    const rows = students.map(student => [
      student.student_id,
      student.full_name,
      student.email || ""
    ]);

    const csv = [headers, ...rows]
      .map(row => row.map(value =>
        '"' + String(value ?? "").replace(/"/g, '""') + '"'
      ).join(","))
      .join("\n");

    const blob = new Blob(
      ["\uFEFF" + csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "Students.csv";
    document.body.appendChild(link);
link.click();
document.body.removeChild(link);

setTimeout(() => {
  URL.revokeObjectURL(url);
}, 1000);

alert("Students CSV exported successfully!");
  } catch (error) {
    alert(error.message);
  }
}
async function deleteStudent(student) {
  const confirmDelete = confirm(
    "Are you sure you want to delete " +
    student.full_name + "?"
  );

  if (!confirmDelete) return;

  try {
    const response = await fetch(
      API + "/api/admin/students/" + student.id,
      {
        method: "DELETE",
        headers: {
          "Authorization": "Bearer " + adminToken
        }
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Delete failed");
    }

    alert("Student deleted successfully!");
    loadStudents();

  } catch (error) {
    alert(error.message);
  }
}
function toggleQuestionForm() {
  const section = document.getElementById("addQuestionSection");

  if (section.style.display === "none") {
    section.style.display = "block";
  } else {
    section.style.display = "none";
  }
}

let multipleQuestionCount = 0;

function addAnotherQuestion() {
  if (multipleQuestionCount >= 100) {
    alert("Maximum 100 questions allowed.");
    return;
  }

  multipleQuestionCount++;

  const container = document.getElementById("multipleQuestions");

  const card = document.createElement("div");
  card.className = "card";

  card.innerHTML = `
    <h4>Question ${multipleQuestionCount}</h4>

    <textarea class="multiQuestionText"
      placeholder="Write question" required></textarea>

    <input class="multiOptionA" placeholder="Option A" required>
    <input class="multiOptionB" placeholder="Option B" required>
    <input class="multiOptionC" placeholder="Option C" required>
    <input class="multiOptionD" placeholder="Option D" required>

    <select class="multiCorrectAnswer" required>
      <option value="">Correct Answer</option>
      <option value="A">A</option>
      <option value="B">B</option>
      <option value="C">C</option>
      <option value="D">D</option>
    </select>

    <input class="multiQuestionMarks"
      type="number" value="1" min="1" required>

    <button type="button" class="removeQuestion">
      Remove Question
    </button>
  `;

  card.querySelector(".removeQuestion").onclick = function() {
    card.remove();
    updateQuestionNumbers();
  };

  container.appendChild(card);
}

function updateQuestionNumbers() {
  const cards = document.querySelectorAll("#multipleQuestions .card");
  multipleQuestionCount = cards.length;

  cards.forEach((card, index) => {
    card.querySelector("h4").textContent = "Question " + (index + 1);
  });
}

document.getElementById("multipleQuestionForm")
.addEventListener("submit", async function(e) {
  e.preventDefault();

  const message = document.getElementById("multipleQuestionMessage");
  const examId = document.getElementById("multiQuestionExam").value;
  const cards = document.querySelectorAll("#multipleQuestions .card");

  if (!examId) {
    message.textContent = "Please select an exam.";
    return;
  }

  if (cards.length === 0) {
    message.textContent = "Please add at least one question.";
    return;
  }

  message.textContent = "Saving questions...";

  try {
    const questions = Array.from(cards).map(card => ({
      exam_id: examId,
      question_text: card.querySelector(".multiQuestionText").value.trim(),
      option_a: card.querySelector(".multiOptionA").value.trim(),
      option_b: card.querySelector(".multiOptionB").value.trim(),
      option_c: card.querySelector(".multiOptionC").value.trim(),
      option_d: card.querySelector(".multiOptionD").value.trim(),
      correct_answer: card.querySelector(".multiCorrectAnswer").value,
      marks: Number(card.querySelector(".multiQuestionMarks").value)
    }));

    if (questions.some(q =>
      !q.question_text || !q.option_a || !q.option_b ||
      !q.option_c || !q.option_d ||
      !["A", "B", "C", "D"].includes(q.correct_answer) ||
      !Number.isInteger(q.marks) || q.marks < 1
    )) {
      throw new Error("Please complete all question fields correctly.");
    }

    const response = await fetch(API + "/api/admin/questions/bulk", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + adminToken
      },
      body: JSON.stringify({ questions })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not save questions");
    }

    message.textContent = "All questions saved successfully!";
    document.getElementById("multipleQuestions").innerHTML = "";
    multipleQuestionCount = 0;
    this.reset();

  } catch (error) {
    message.textContent = error.message;
  }
});

document.getElementById("manageQuestionExam")
.addEventListener("change", loadManagedQuestions);

async function loadManagedQuestions() {
  const examId = document.getElementById("manageQuestionExam").value;
  const list = document.getElementById("adminQuestionsList");

  if (!examId) {
    list.textContent = "Please select an exam.";
    return;
  }

  list.textContent = "Loading questions...";

  try {
    const response = await fetch(
      API + "/api/admin/exams/" + examId + "/questions",
      {
        headers: {
          "Authorization": "Bearer " + adminToken
        }
      }
    );

    const questions = await response.json();

    if (!response.ok) {
      throw new Error(questions.message || "Could not load questions");
    }

    list.innerHTML = "";

    if (questions.length === 0) {
      list.textContent = "No questions found.";
      return;
    }

    questions.forEach((q, index) => {
      const card = document.createElement("div");
      card.className = "card";

      const title = document.createElement("h4");
      title.textContent = "Question " + (index + 1);

      const question = document.createElement("p");
      question.textContent = q.question_text;

      const answer = document.createElement("p");
      answer.textContent = "Correct Answer: " + q.correct_answer;

      const marks = document.createElement("p");
      marks.textContent = "Marks: " + q.marks;

const editButton = document.createElement("button");
editButton.textContent = "Edit Question";
editButton.onclick = () => editManagedQuestion(q);

const deleteButton = document.createElement("button");
deleteButton.textContent = "Delete Question";
deleteButton.onclick = () => deleteManagedQuestion(q.id);

card.append(
  title,
  question,
  answer,
  marks,
  editButton,
  deleteButton
);

list.appendChild(card);

      
    });

  } catch (error) {
    list.textContent = error.message;
  }
}

async function editManagedQuestion(q) {
  const questionText = prompt("Edit Question:", q.question_text);
  if (questionText === null) return;

  const optionA = prompt("Edit Option A:", q.option_a);
  if (optionA === null) return;

  const optionB = prompt("Edit Option B:", q.option_b);
  if (optionB === null) return;

  const optionC = prompt("Edit Option C:", q.option_c);
  if (optionC === null) return;

  const optionD = prompt("Edit Option D:", q.option_d);
  if (optionD === null) return;

  const correctAnswer = prompt(
    "Correct Answer (A, B, C, D):",
    q.correct_answer
  );

  if (correctAnswer === null) return;

  const marks = prompt("Marks:", q.marks);
  if (marks === null) return;

  try {
    const response = await fetch(
      API + "/api/admin/questions/" + q.id,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + adminToken
        },
        body: JSON.stringify({
          question_text: questionText,
          option_a: optionA,
          option_b: optionB,
          option_c: optionC,
          option_d: optionD,
          correct_answer: correctAnswer.trim().toUpperCase(),
          marks: Number(marks)
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Update failed");
    }

    alert("Question updated successfully!");
    loadManagedQuestions();

  } catch (error) {
    alert(error.message);
  }
}

async function deleteManagedQuestion(id) {
  const confirmed = confirm(
    "Are you sure you want to delete this question?"
  );

  if (!confirmed) return;

  try {
    const response = await fetch(
      API + "/api/admin/questions/" + id,
      {
        method: "DELETE",
        headers: {
          "Authorization": "Bearer " + adminToken
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Delete failed");
    }

    alert("Question deleted successfully!");
    loadManagedQuestions();

  } catch (error) {
    alert(error.message);
  }
}
async function editExam(exam) {
  const title = prompt("Enter new exam title:", exam.title);
  if (title === null || title.trim() === "") return;

  const subject = prompt(
    "Enter new subject:",
    exam.course_name || ""
  );
  if (subject === null || subject.trim() === "") return;

  const duration = prompt(
    "Enter duration in minutes:",
    exam.duration_minutes
  );
  if (duration === null || Number(duration) <= 0) return;

  try {
    const response = await fetch(API + "/api/admin/exams/" + exam.id, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + adminToken
      },
      body: JSON.stringify({
        title: title.trim(),
        course_name: subject.trim(),
        duration_minutes: Number(duration)
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not update exam");
    }

    alert("Exam updated successfully!");
    loadExams();

  } catch (error) {
    alert(error.message);
  }
}
async function deleteExam(examId) {
  const confirmDelete = confirm(
    "Are you sure you want to delete this exam?"
  );

  if (!confirmDelete) return;

  try {
    const response = await fetch(
      API + "/api/admin/exams/" + examId,
      {
        method: "DELETE",
        headers: {
          "Authorization": "Bearer " + adminToken
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not delete exam");
    }

    alert("Exam deleted successfully!");
    loadExams();

  } catch (error) {
    alert(error.message);
  }
}
async function resetExamAttempt() {
  const studentSelect = document.getElementById("resetStudentSelect");
  const examSelect = document.getElementById("resetExamSelect");
  const message = document.getElementById("resetAttemptMessage");

  const studentId = studentSelect.value;
  const examId = examSelect.value;

  if (!studentId || !examId) {
    message.textContent = "Please select a student and an exam.";
    return;
  }

  const studentName = studentSelect.options[studentSelect.selectedIndex].text;
  const examName = examSelect.options[examSelect.selectedIndex].text;

  if (!confirm(`Reset attempt for ${studentName} in ${examName}?`)) {
    return;
  }

  message.textContent = "Resetting...";

  try {
    const response = await fetch(
      API + `/api/admin/students/${studentId}/exams/${examId}/reset`,
      {
        method: "DELETE",
        headers: {
          "Authorization": "Bearer " + adminToken
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Reset failed.");
    }

    message.textContent = data.message;
  } catch (error) {
    message.textContent = error.message;
  }
}
async function loadDashboardStats() {
  const message = document.getElementById("statsMessage");

  message.textContent = "Loading statistics...";

  try {
    const headers = {
      "Authorization": "Bearer " + adminToken
    };

    const [studentsResponse, examsResponse, resultsResponse] =
      await Promise.all([
        fetch(API + "/api/admin/students", { headers }),
        fetch(API + "/api/admin/exams", { headers }),
        fetch(API + "/api/admin/results", { headers })
      ]);

    const students = await studentsResponse.json();
    const exams = await examsResponse.json();
    const results = await resultsResponse.json();

    if (!studentsResponse.ok ||
        !examsResponse.ok ||
        !resultsResponse.ok) {
      throw new Error("Could not load dashboard statistics.");
    }

    const totalScore = results.reduce(
      (sum, result) => sum + Number(result.score || 0), 0
    );

    const totalMarks = results.reduce(
      (sum, result) => sum + Number(result.total_marks || 0), 0
    );

    const average = totalMarks > 0
      ? (totalScore / totalMarks) * 100
      : 0;

    document.getElementById("statsStudents").textContent =
      students.length;

    document.getElementById("statsExams").textContent =
      exams.length;

    document.getElementById("statsAttempts").textContent =
      results.length;

    document.getElementById("statsAverage").textContent =
      average.toFixed(2) + "%";

    message.textContent = "Statistics updated successfully!";

  } catch (error) {
    message.textContent = error.message;
  }
}

async function loadTopStudents() {
  const container = document.getElementById("topStudentsList");
  container.textContent = "Loading ranking...";

  try {
    const response = await fetch(API + "/api/admin/results", {
      headers: {
        "Authorization": "Bearer " + adminToken
      }
    });

    const results = await response.json();

    if (!response.ok) {
      throw new Error("Could not load student results.");
    }

    const studentsMap = new Map();

    results.forEach(result => {
      const student = result.students;
      if (!student) return;

      const id = student.student_id;

      if (!studentsMap.has(id)) {
        studentsMap.set(id, {
          id,
          name: student.full_name,
          score: 0,
          total: 0
        });
      }

      const record = studentsMap.get(id);
      record.score += Number(result.score || 0);
      record.total += Number(result.total_marks || 0);
    });

    const ranking = [...studentsMap.values()]
      .map(student => ({
        ...student,
        average: student.total > 0
          ? (student.score / student.total) * 100
          : 0
      }))
      .sort((a, b) => b.average - a.average)
      .slice(0, 10);

    container.innerHTML = "";

    if (ranking.length === 0) {
      container.textContent = "No student results available.";
      return;
    }

    ranking.forEach((student, index) => {
      const item = document.createElement("p");

      item.textContent =
        `${index + 1}. ${student.name} (${student.id}) - ${student.average.toFixed(2)}%`;

      container.appendChild(item);
    });

  } catch (error) {
    container.textContent = error.message;
  }
}

async function loadSubjectPerformance() {
  const container = document.getElementById("subjectPerformance");
  container.textContent = "Loading subject performance...";

  try {
    const response = await fetch(API + "/api/admin/results", {
      headers: {
        "Authorization": "Bearer " + adminToken
      }
    });

    const results = await response.json();

    if (!response.ok) {
      throw new Error("Could not load subject performance.");
    }

    const subjects = {};

    results.forEach(result => {
      const subject =
        result.exams?.course_name ||
        result.exams?.title ||
        "Unknown Subject";

      if (!subjects[subject]) {
        subjects[subject] = { score: 0, total: 0, count: 0 };
      }

      subjects[subject].score += Number(result.score || 0);
      subjects[subject].total += Number(result.total_marks || 0);
      subjects[subject].count++;
    });

    container.innerHTML = "";

    Object.entries(subjects).forEach(([name, data]) => {
      const average = data.total > 0
        ? (data.score / data.total) * 100
        : 0;

      const item = document.createElement("p");
      item.textContent =
        `${name}: ${average.toFixed(2)}% (${data.count} submissions)`;

      container.appendChild(item);
    });

    if (Object.keys(subjects).length === 0) {
      container.textContent = "No results available yet.";
    }

  } catch (error) {
    container.textContent = error.message;
  }
}
