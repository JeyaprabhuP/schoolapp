import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2, BarChart3 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import {
  performanceApi, studentsApi, classesApi,
  type PerformanceRecord, type Student, type ClassInfo,
} from "@/lib/api";

export default function Performance() {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [records, setRecords] = useState<PerformanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    student_id: "",
    class_id: "",
    subject: "",
    score: "",
    max_score: "100",
    exam_type: "",
    date: new Date().toISOString().split("T")[0],
    remarks: "",
  });

  // Filters
  const [filterStudentId, setFilterStudentId] = useState<string>("");
  const [filterClassId, setFilterClassId] = useState<string>("");

  useEffect(() => {
    loadInitial();
  }, []);

  async function loadInitial() {
    try {
      const [s, c, r] = await Promise.all([
        studentsApi.list(),
        classesApi.list(),
        performanceApi.list(),
      ]);
      setStudents(s);
      setClasses(c);
      setRecords(r);
    } catch (err) {
      console.error("Failed to load:", err);
    } finally {
      setLoading(false);
    }
  }

  async function loadRecords() {
    try {
      const r = await performanceApi.list(
        filterStudentId && filterStudentId !== "all" ? Number(filterStudentId) : undefined,
        filterClassId && filterClassId !== "all" ? Number(filterClassId) : undefined
      );
      setRecords(r);
    } catch (err) {
      console.error("Failed to load records:", err);
    }
  }

  useEffect(() => {
    loadRecords();
  }, [filterStudentId, filterClassId]);

  function openCreate() {
    setForm({
      student_id: "",
      class_id: "",
      subject: "",
      score: "",
      max_score: "100",
      exam_type: "",
      date: new Date().toISOString().split("T")[0],
      remarks: "",
    });
    setError("");
    setDialogOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await performanceApi.create({
        student_id: Number(form.student_id),
        class_id: Number(form.class_id),
        subject: form.subject,
        score: Number(form.score),
        max_score: Number(form.max_score),
        exam_type: form.exam_type || null,
        date: form.date || null,
        remarks: form.remarks || null,
      });
      setDialogOpen(false);
      loadRecords();
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Delete this performance record?")) return;
    try {
      await performanceApi.delete(id);
      loadRecords();
    } catch (err) {
      console.error("Failed to delete:", err);
    }
  }

  const gradeColor = (percentage: number) => {
    if (percentage >= 90) return "success" as const;
    if (percentage >= 75) return "default" as const;
    if (percentage >= 60) return "warning" as const;
    return "destructive" as const;
  };

  const gradeLabel = (percentage: number) => {
    if (percentage >= 90) return "A";
    if (percentage >= 80) return "B";
    if (percentage >= 70) return "C";
    if (percentage >= 60) return "D";
    return "F";
  };

  // Chart data: average score per subject
  const subjectAvg = records.reduce<Record<string, { total: number; count: number }>>((acc, r) => {
    if (!acc[r.subject]) acc[r.subject] = { total: 0, count: 0 };
    acc[r.subject].total += r.percentage;
    acc[r.subject].count += 1;
    return acc;
  }, {});

  const chartData = Object.entries(subjectAvg).map(([subject, data]) => ({
    subject,
    average: Math.round(data.total / data.count),
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Performance</h1>
          <p className="text-slate-500 mt-1">Track student grades and performance</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Add Record
        </Button>
      </div>

      <Tabs defaultValue="records">
        <TabsList>
          <TabsTrigger value="records">Records</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="records" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex gap-4 items-end">
                <div className="flex-1 max-w-xs">
                  <Label>Filter by Student</Label>
                  <Select value={filterStudentId} onValueChange={setFilterStudentId}>
                    <SelectTrigger>
                      <SelectValue placeholder="All students" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Students</SelectItem>
                      {/* Selecting 'all' resets the filter */}
                      {students.map((s) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.first_name} {s.last_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1 max-w-xs">
                  <Label>Filter by Class</Label>
                  <Select value={filterClassId} onValueChange={setFilterClassId}>
                    <SelectTrigger>
                      <SelectValue placeholder="All classes" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Classes</SelectItem>
                      {/* Selecting 'all' resets the filter */}
                      {classes.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Percentage</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead>Exam Type</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center text-slate-500 py-8">
                        No performance records found
                      </TableCell>
                    </TableRow>
                  ) : (
                    records.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell className="font-medium">{record.student_name}</TableCell>
                        <TableCell>{record.class_name}</TableCell>
                        <TableCell>{record.subject}</TableCell>
                        <TableCell>{record.score}/{record.max_score}</TableCell>
                        <TableCell>{record.percentage}%</TableCell>
                        <TableCell>
                          <Badge variant={gradeColor(record.percentage)}>
                            {gradeLabel(record.percentage)}
                          </Badge>
                        </TableCell>
                        <TableCell>{record.exam_type || "-"}</TableCell>
                        <TableCell>{record.date || "-"}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(record.id)}>
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          {chartData.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Average Score by Subject
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="subject" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Bar dataKey="average" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="py-8 text-center text-slate-500">
                No performance data to display. Add some records first.
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Performance Record</DialogTitle>
            <DialogDescription>Record a student's grade or score</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div className="bg-red-50 text-red-700 px-3 py-2 rounded text-sm">{error}</div>}
            <div>
              <Label>Student *</Label>
              <Select value={form.student_id} onValueChange={(v) => setForm({ ...form, student_id: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select student" />
                </SelectTrigger>
                <SelectContent>
                  {students.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.first_name} {s.last_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Class *</Label>
              <Select value={form.class_id} onValueChange={(v) => setForm({ ...form, class_id: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select class" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Subject *</Label>
              <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required placeholder="e.g. Mathematics" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Score *</Label>
                <Input type="number" value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })} required min="0" />
              </div>
              <div>
                <Label>Max Score</Label>
                <Input type="number" value={form.max_score} onChange={(e) => setForm({ ...form, max_score: e.target.value })} min="1" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Exam Type</Label>
                <Select value={form.exam_type} onValueChange={(v) => setForm({ ...form, exam_type: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="quiz">Quiz</SelectItem>
                    <SelectItem value="midterm">Midterm</SelectItem>
                    <SelectItem value="final">Final</SelectItem>
                    <SelectItem value="assignment">Assignment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Date</Label>
                <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
            </div>
            <div>
              <Label>Remarks</Label>
              <Input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Optional notes" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit">Add Record</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
