
require("dotenv").config();
const crypto = require("crypto");
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { createClient } = require("@supabase/supabase-js");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

const db = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Home
app.get("/", (req, res) => {
  res.json({
    message: "Grade 12 Exam Portal Backend is running"
  });
});

// Health Check
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    database: process.env.SUPABASE_URL ? "configured" : "missing"
  });
});

// Student Registration
app.post("/api/register", async (req, res) => {
  try {
    const {
      student_id,
      full_name,
      email,
      phone,
      password
    } = req.body;

    if (!student_id || !full_name || !email || !password) {
      return res.status(400).json({
        message: "Please fill all required fields"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters"
      });
    }

    const password_hash = await bcrypt.hash(password, 12);

    const { data, error } = await db
      .from("students")
      .insert([{
        student_id,
        full_name,
        email,
        phone,
        password_hash
      }])
      .select("id, student_id, full_name, email")
      .single();

    if (error) {
  if (error.code === "23505") {
    return res.status(409).json({
      message: "Student ID or Email already registered. Please Login."
    });
  }

  throw error;
}

    res.status(201).json({
      message: "Registration successful",
      student: data
    });

  } catch (error) {
    console.error("Registration error:", error.message);

    res.status(400).json({
      message: "Registration failed. Check Student ID or Email."
    });
  }
});

// Student Login
app.post("/api/login", async (req, res) => {
  try {
    const { student_id, password } = req.body;

    if (!student_id || !password) {
      return res.status(400).json({
        message: "Student ID and password are required"
      });
    }

    const { data: student, error } = await db
      .from("students")
      .select("*")
      .eq("student_id", student_id)
      .single();

    if (error || !student) {
      return res.status(401).json({
        message: "Invalid Student ID or Password"
      });
    }

    const validPassword = await bcrypt.compare(
      password,
      student.password_hash
    );

    if (!validPassword) {
      return res.status(401).json({
        message: "Invalid Student ID or Password"
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing");
    }

    const token = jwt.sign(
      { id: student.id, student_id: student.student_id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login successful",
      token,
      student: {
        id: student.id,
        student_id: student.student_id,
        full_name: student.full_name,
        email: student.email
      }
    });

  } catch (error) {
    console.error("Login error:", error.message);

    res.status(500).json({
      message: "Login failed"
    });
  }
});

// Get questions for a published exam
app.get("/api/exams/:id/questions", async (req, res) => {
  try {
    const { id } = req.params;

    const { data: exam, error: examError } = await db
      .from("exams")
      .select("id, title, duration_minutes")
      .eq("id", id)
      .eq("is_published", true)
      .single();

    if (examError || !exam) {
      return res.status(404).json({
        message: "Exam not found or not published"
      });
    }

    const { data: questions, error } = await db
      .from("questions")
      .select("id, question_text, option_a, option_b, option_c, option_d, marks")
      .eq("exam_id", id);

    if (error) throw error;

    res.json({
      exam,
      questions
    });

  } catch (error) {
    console.error("Questions error:", error.message);
    res.status(500).json({
      message: "Could not load exam questions"
    });
  }
});

// Public: List published exams
app.get("/api/exams", async (req, res) => {
  try {
    const { data, error } = await db
      .from("exams")
      .select("id, title, course_name, duration_minutes")
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json(data || []);

  } catch (error) {
    console.error("Load exams error:", error.message);

    res.status(500).json({
      message: "Could not load exams"
    });
  }
});
// Admin: List All Exams
app.get("/api/admin/exams", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({
        message: "Unauthorized"
      });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const { data, error } = await db
      .from("exams")
      .select("id, title, course_name, duration_minutes, is_published, results_published, created_at")
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json(data || []);

  } catch (error) {
    console.error("Admin exams error:", error.message);

    res.status(500).json({
      message: "Could not load admin exams"
    });
  }
});// Admin: Publish or Unpublish Exam Results
app.patch("/api/admin/exams/:id/results-status", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const { results_published } = req.body;

    if (typeof results_published !== "boolean") {
      return res.status(400).json({
        message: "Invalid results status"
      });
    }

    const { data, error } = await db
      .from("exams")
      .update({ results_published })
      .eq("id", req.params.id)
      .select("id, title, results_published")
      .single();

    if (error) throw error;

    res.json({
      message: "Results status updated successfully",
      exam: data
    });

  } catch (error) {
    console.error("Results status error:", error.message);
    res.status(500).json({
      message: "Could not update results status"
    });
  }
});// Student: Get My Exam Results
app.get("/api/student/results", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({
        message: "Unauthorized"
      });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const { data, error } = await db
      .from("results")
      .select("id, score, total_marks, submitted_at, exams(title,course_name,results_published)")
      .eq("student_id", decoded.id)
      .order("submitted_at", { ascending: false });

    if (error) throw error;

    const studentResults = (data || []).map(result => {
      const published =
        result.exams?.results_published === true;

      return {
  exam_title: result.exams?.title || "Exam",
  subject: result.exams?.course_name || "General",
  results_published: published,
  score: published ? result.score : null,
  total_marks: published ? result.total_marks : null,
  submitted_at: result.submitted_at
};
    });
console.log("Student results:", studentResults);
    res.json(studentResults);

  } catch (error) {
    console.error("Student results error:", error.message);

    res.status(500).json({
      message: "Could not load student results"
    });
  }
});
// Start Server
// Submit Exam Results

app.post("/api/exams/:id/submit", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const examId = req.params.id;
    const { answers } = req.body;

    if (!Array.isArray(answers)) {
      return res.status(400).json({ message: "Invalid answers" });
    }

    // Check whether student has already submitted
    const { data: existingResult, error: checkError } = await db
      .from("results")
      .select("id")
      .eq("student_id", decoded.id)
      .eq("exam_id", examId)
      .maybeSingle();

    if (checkError) throw checkError;

    if (existingResult) {
      return res.status(409).json({
        message: "You have already submitted this exam. Only one attempt is allowed."
      });
    }

    // Load exam questions
    const { data: questions, error: questionError } = await db
      .from("questions")
      .select("id, correct_answer, marks")
      .eq("exam_id", examId);

    if (questionError) throw questionError;

    let score = 0;
    let totalMarks = 0;

    questions.forEach(question => {
      const marks = question.marks || 1;
      totalMarks += marks;

      const studentAnswer = answers.find(
        a => a.question_id === question.id
      );

      if (
        studentAnswer &&
        studentAnswer.answer === question.correct_answer
      ) {
        score += marks;
      }
    });

    // Save result
    const { error: saveError } = await db
      .from("results")
      .insert({
        student_id: decoded.id,
        exam_id: examId,
        score,
        total_marks: totalMarks,
        answers
      });

    if (saveError) {
      if (saveError.code === "23505") {
        return res.status(409).json({
          message: "You have already submitted this exam. Only one attempt is allowed."
        });
      }

      throw saveError;
    }

    res.json({
      message: "Exam submitted successfully",
      score,
      total_marks: totalMarks
    });

  } catch (error) {
    console.error("Submit exam error:", error);
    res.status(500).json({
      message: "Could not submit exam"
    });
  }
});
// Admin Login
app.post("/api/admin/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!process.env.ADMIN_USERNAME ||
        !process.env.ADMIN_PASSWORD_HASH) {
      return res.status(500).json({
        message: "Admin environment variables are missing"
      });
    }

    if (username !== process.env.ADMIN_USERNAME) {
      return res.status(401).json({
        message: "Invalid username or password"
      });
    }

    const storedHash = process.env.ADMIN_PASSWORD_HASH || "";
const parts = storedHash.split(":");

let validPassword = false;

if (parts.length === 2) {
  const [salt, savedHash] = parts;

  const calculatedHash = crypto
    .scryptSync(password, salt, 64)
    .toString("hex");

  const savedBuffer = Buffer.from(savedHash, "hex");
  const calculatedBuffer = Buffer.from(calculatedHash, "hex");

  if (
    savedBuffer.length === calculatedBuffer.length &&
    savedBuffer.length === 64
  ) {
    validPassword = crypto.timingSafeEqual(
      savedBuffer,
      calculatedBuffer
    );
  }
}

    if (!validPassword) {
      return res.status(401).json({
        message: "Invalid username or password"
      });
    }

    const token = jwt.sign(
      { role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Admin login successful",
      token
    });

  } catch (error) {
    console.error("Admin login error:", error.message);

    res.status(500).json({
      message: "Admin login failed"
    });
  }
});app.get("/api/admin/setup-check", (req, res) => {
  res.json({
    bcryptReady: true,
    usernameConfigured: !!process.env.ADMIN_USERNAME,
    passwordHashConfigured: !!process.env.ADMIN_PASSWORD_HASH
  });
});// Admin: View All Students
app.get("/api/admin/students", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({
        message: "Unauthorized"
      });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const { data, error } = await db
      .from("students")
      .select("id,student_id,full_name,email")
      .order("id", { ascending: false });

    if (error) throw error;

    res.json(data);

  } catch (error) {
    console.error("Students error:", error.message);

    res.status(500).json({
      message: "Could not load students"
    });
  }
});app.patch("/api/admin/students/:id", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({
        message: "Unauthorized"
      });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const { full_name, email } = req.body;

    if (!full_name || !full_name.trim()) {
      return res.status(400).json({
        message: "Student name is required"
      });
    }

    const { data, error } = await db
      .from("students")
      .update({
        full_name: full_name.trim(),
        email: email || null
      })
      .eq("id", req.params.id)
      .select("id,student_id,full_name,email")
      .single();

    if (error) throw error;

    res.json({
      message: "Student updated successfully",
      student: data
    });

  } catch (error) {
    console.error("Update student error:", error.message);

    res.status(500).json({
      message: "Could not update student"
    });
  }
});app.delete("/api/admin/students/:id", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({
        message: "Unauthorized"
      });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const studentId = req.params.id;

    // Check whether student has exam results
    const { data: results, error: resultError } = await db
      .from("results")
      .select("id")
      .eq("student_id", studentId)
      .limit(1);

    if (resultError) throw resultError;

    if (results && results.length > 0) {
      return res.status(409).json({
        message: "Student has exam results and cannot be deleted."
      });
    }

    const { error } = await db
      .from("students")
      .delete()
      .eq("id", studentId);

    if (error) throw error;

    res.json({
      message: "Student deleted successfully"
    });

  } catch (error) {
    console.error("Delete student error:", error.message);

    res.status(500).json({
      message: "Could not delete student"
    });
  }
});
// Admin: Create a new exam
app.post("/api/admin/exams", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({
        message: "Unauthorized"
      });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const {
      title,
      course_name,
      duration_minutes
    } = req.body;

    if (!title || !course_name || !duration_minutes ||
        Number(duration_minutes) <= 0) {
      return res.status(400).json({
        message: "Please enter valid exam details"
      });
    }

    const { data, error } = await db
      .from("exams")
      .insert([{
        title,
        course_name,
        duration_minutes: Number(duration_minutes),
        is_published: false
      }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      message: "Exam created successfully",
      exam: data
    });

  } catch (error) {
    console.error("Create exam error:", error.message);

    res.status(500).json({
      message: "Could not create exam"
    });
  }
});
// Admin: Add exam question
app.post("/api/admin/questions", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({
        message: "Unauthorized"
      });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const {
      exam_id,
      question_text,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_answer,
      marks
    } = req.body;

    if (
      !exam_id ||
      !question_text ||
      !option_a ||
      !option_b ||
      !option_c ||
      !option_d ||
      !["A", "B", "C", "D"].includes(correct_answer)
    ) {
      return res.status(400).json({
        message: "Please complete all question fields"
      });
    }

    const { data, error } = await db
      .from("questions")
      .insert([{
        exam_id,
        question_text,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_answer,
        marks: Number(marks) || 1
      }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      message: "Question saved successfully",
      question: data
    });

  } catch (error) {
    console.error("Add question error:", error.message);

    res.status(500).json({
      message: "Could not save question"
    });
  }
});

// Admin: Add multiple exam questions
app.post("/api/admin/questions/bulk", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({
        message: "Unauthorized"
      });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const { questions } = req.body;

    if (
      !Array.isArray(questions) ||
      questions.length < 1 ||
      questions.length > 100
    ) {
      return res.status(400).json({
        message: "Enter between 1 and 100 questions"
      });
    }

    const validQuestions = questions.every(q =>
      q.exam_id &&
      q.question_text?.trim() &&
      q.option_a?.trim() &&
      q.option_b?.trim() &&
      q.option_c?.trim() &&
      q.option_d?.trim() &&
      ["A", "B", "C", "D"].includes(q.correct_answer) &&
      Number.isInteger(Number(q.marks)) &&
      Number(q.marks) >= 1
    );

    if (!validQuestions) {
      return res.status(400).json({
        message: "Some question fields are invalid"
      });
    }

    const rows = questions.map(q => ({
      exam_id: q.exam_id,
      question_text: q.question_text.trim(),
      option_a: q.option_a.trim(),
      option_b: q.option_b.trim(),
      option_c: q.option_c.trim(),
      option_d: q.option_d.trim(),
      correct_answer: q.correct_answer,
      marks: Number(q.marks)
    }));

    const { data, error } = await db
      .from("questions")
      .insert(rows)
      .select();

    if (error) throw error;

    res.status(201).json({
      message: "All questions saved successfully",
      count: data.length
    });

  } catch (error) {
    console.error("Bulk questions error:", error.message);

    res.status(500).json({
      message: "Could not save questions"
    });
  }
});

// Admin: Publish or Unpublish Exam
app.patch("/api/admin/exams/:id/publish", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({
        message: "Unauthorized"
      });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const { is_published } = req.body;

    if (typeof is_published !== "boolean") {
      return res.status(400).json({
        message: "Invalid publish status"
      });
    }

    const { data, error } = await db
      .from("exams")
      .update({ is_published })
      .eq("id", req.params.id)
      .select()
      .single();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        message: "Exam not found"
      });
    }

    res.json({
      message: is_published
        ? "Exam published successfully"
        : "Exam unpublished successfully",
      exam: data
    });

  } catch (error) {
    console.error("Publish exam error:", error.message);

    res.status(500).json({
      message: "Could not update exam status"
    });
  }
});// Admin: View Exam Results
app.get("/api/admin/results", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({
        message: "Unauthorized"
      });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const { data, error } = await db
      .from("results")
      .select(`
  id,
  student_id,
  exam_id,
  score,
  total_marks,
  submitted_at,
exams(title, course_name),
students(student_id, full_name, email)
`)
      .order("submitted_at", { ascending: false });

    if (error) throw error;

    res.json(data || []);

  } catch (error) {
    console.error("Admin results error:", error.message);

    res.status(500).json({
      message: "Could not load exam results"
    });
  }
});// Student: View My Results
app.get("/api/student/results", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({
        message: "Please login first"
      });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const { data, error } = await db
      .from("results")
      .select(`
        id,
        score,
        total_marks,
        submitted_at,
        exams(title)
      `)
      .eq("student_id", decoded.id)
      .order("submitted_at", { ascending: false });

    if (error) throw error;

    res.json(data || []);

  } catch (error) {
    console.error("Student results error:", error.message);

    res.status(401).json({
      message: "Could not load your results"
    });
  }
});
// Admin: Bulk Upload Questions (maximum 100)
app.post("/api/admin/questions/bulk", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const { questions } = req.body;

    if (!Array.isArray(questions) ||
        questions.length === 0 ||
        questions.length > 100) {
      return res.status(400).json({
        message: "Upload between 1 and 100 questions"
      });
    }

    const valid = questions.every(q =>
      q.exam_id &&
      q.question_text &&
      q.option_a &&
      q.option_b &&
      q.option_c &&
      q.option_d &&
      ["A", "B", "C", "D"].includes(q.correct_answer)
    );

    if (!valid) {
      return res.status(400).json({
        message: "Some questions have missing or invalid fields"
      });
    }

    const { data, error } = await db
      .from("questions")
      .insert(questions)
      .select("id");

    if (error) throw error;

    res.json({
      message: "Questions uploaded successfully",
      count: data.length
    });

  } catch (error) {
    console.error("Bulk upload error:", error.message);
    res.status(500).json({
      message: "Bulk upload failed"
    });
  }
});



// Admin: List questions for an exam
app.get("/api/admin/exams/:id/questions", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const { data, error } = await db
      .from("questions")
      .select("*")
      .eq("exam_id", req.params.id)
      .order("created_at", { ascending: true });

    if (error) throw error;

    res.json(data || []);

  } catch (error) {
    console.error("List questions error:", error.message);

    res.status(500).json({
      message: "Could not load questions"
    });
  }
});

app.patch("/api/admin/questions/:id", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const {
      question_text,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_answer,
      marks
    } = req.body;

    if (
      !question_text?.trim() ||
      !option_a?.trim() ||
      !option_b?.trim() ||
      !option_c?.trim() ||
      !option_d?.trim() ||
      !["A", "B", "C", "D"].includes(correct_answer) ||
      !Number.isInteger(Number(marks)) ||
      Number(marks) < 1
    ) {
      return res.status(400).json({
        message: "Please complete all fields correctly"
      });
    }

    const { data, error } = await db
      .from("questions")
      .update({
        question_text: question_text.trim(),
        option_a: option_a.trim(),
        option_b: option_b.trim(),
        option_c: option_c.trim(),
        option_d: option_d.trim(),
        correct_answer,
        marks: Number(marks)
      })
      .eq("id", req.params.id)
      .select()
      .single();

    if (error) throw error;

    res.json({
      message: "Question updated successfully",
      question: data
    });

  } catch (error) {
    console.error("Update question error:", error.message);
    res.status(500).json({
      message: "Could not update question"
    });
  }
});

app.delete("/api/admin/questions/:id", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({
        message: "Unauthorized"
      });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const { data, error } = await db
      .from("questions")
      .delete()
      .eq("id", req.params.id)
      .select()
      .single();

    if (error) throw error;

    res.json({
      message: "Question deleted successfully",
      question: data
    });

  } catch (error) {
    console.error("Delete question error:", error.message);

    res.status(500).json({
      message: "Could not delete question"
    });
  }
});
// Admin: Update Exam
app.patch("/api/admin/exams/:id", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({
        message: "Unauthorized"
      });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const { title, course_name, duration_minutes } = req.body;

    if (!title || !course_name || !duration_minutes ||
        Number(duration_minutes) <= 0) {
      return res.status(400).json({
        message: "Please provide valid exam details"
      });
    }

    const { data, error } = await db
      .from("exams")
      .update({
        title: title.trim(),
        course_name: course_name.trim(),
        duration_minutes: Number(duration_minutes)
      })
      .eq("id", req.params.id)
      .select()
      .single();

    if (error) throw error;

    res.json({
      message: "Exam updated successfully",
      exam: data
    });

  } catch (error) {
    console.error("Update exam error:", error.message);

    res.status(500).json({
      message: "Could not update exam"
    });
  }
});
// Admin: Delete Exam
app.delete("/api/admin/exams/:id", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({
        message: "Unauthorized"
      });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    const examId = req.params.id;

    // Check whether exam has submitted results
    const { data: existingResults, error: checkError } = await db
      .from("results")
      .select("id")
      .eq("exam_id", examId)
      .limit(1);

    if (checkError) throw checkError;

    if (existingResults && existingResults.length > 0) {
      return res.status(409).json({
        message: "Cannot delete this exam because student results exist."
      });
    }

    const { error } = await db
      .from("exams")
      .delete()
      .eq("id", examId);

    if (error) throw error;

    res.json({
      message: "Exam deleted successfully"
    });

  } catch (error) {
    console.error("Delete exam error:", error.message);

    res.status(500).json({
      message: "Could not delete exam"
    });
  }
});

app.delete("/api/admin/students/:studentId/exams/:examId/reset", async (req, res) => {
  try {
    const auth = req.headers.authorization;

    if (!auth) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const { studentId, examId } = req.params;

    const { data, error } = await db
      .from("results")
      .delete()
      .eq("student_id", studentId)
      .eq("exam_id", examId)
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
      return res.status(404).json({
        message: "No exam attempt found for this student."
      });
    }

    res.json({
      message: "Student exam attempt reset successfully."
    });

  } catch (error) {
    console.error("Reset attempt error:", error.message);
    res.status(500).json({
      message: "Could not reset exam attempt."
    });
  }
});

app.listen(PORT, () => {
  console.log("Grade 12 Exam Portal running on port " + PORT);
});
