import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ClipboardCheck, Save } from "lucide-react";
import {
  classesApi, studentsApi, attendanceApi,
  type ClassInfo, type Student, type AttendanceRecord, type AttendanceStats,
} from "@/lib/api";

export default function Attendance() {
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [attendanceMap, setAttendanceMap] = useState<Record<number, string>>({});
  const [, setExistingRecords] = useState<AttendanceRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // Stats tab
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [stats, setStats] = useState<AttendanceStats | null>(null);
  const [studentHistory, setStudentHistory] = useState<AttendanceRecord[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const [c, s] = await Promise.all([classesApi.list(), studentsApi.list()]);
        setClasses(c);
        setAllStudents(s);
      } catch (err) {
        console.error("Failed to load:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  useEffect(() => {
    if (selectedClassId) {
      loadClassStudents();
      loadExistingAttendance();
    }
  }, [selectedClassId, selectedDate]);

  async function loadClassStudents() {
    try {
      const data = await studentsApi.list(Number(selectedClassId));
      setStudents(data);
      // Initialize attendance map
      const map: Record<number, string> = {};
      data.forEach((s) => {
        map[s.id] = "present";
      });
      setAttendanceMap(map);
    } catch (err) {
      console.error("Failed to load students:", err);
    }
  }

  async function loadExistingAttendance() {
    try {
      const records = await attendanceApi.list(Number(selectedClassId), selectedDate);
      setExistingRecords(records);
      // Update attendance map with existing records
      const map: Record<number, string> = {};
      records.forEach((r) => {
        map[r.student_id] = r.status;
      });
      setAttendanceMap((prev) => ({ ...prev, ...map }));
    } catch (err) {
      console.error("Failed to load attendance:", err);
    }
  }

  async function handleSaveAttendance() {
    if (!selectedClassId) return;
    setSaving(true);
    try {
      const records = Object.entries(attendanceMap).map(([studentId, status]) => ({
        student_id: Number(studentId),
        class_id: Number(selectedClassId),
        date: selectedDate,
        status,
      }));
      await attendanceApi.mark({
        class_id: Number(selectedClassId),
        date: selectedDate,
        records,
      });
      loadExistingAttendance();
    } catch (err) {
      console.error("Failed to save:", err);
    } finally {
      setSaving(false);
    }
  }

  async function loadStudentStats() {
    if (!selectedStudentId) return;
    try {
      const [s, h] = await Promise.all([
        attendanceApi.getStats(Number(selectedStudentId)),
        attendanceApi.getStudentAttendance(Number(selectedStudentId)),
      ]);
      setStats(s);
      setStudentHistory(h);
    } catch (err) {
      console.error("Failed to load stats:", err);
    }
  }

  useEffect(() => {
    if (selectedStudentId) loadStudentStats();
  }, [selectedStudentId]);

  const statusColor = (status: string) => {
    switch (status) {
      case "present": return "success" as const;
      case "absent": return "destructive" as const;
      case "late": return "warning" as const;
      default: return "secondary" as const;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Attendance</h1>
        <p className="text-slate-500 mt-1">Mark and track student attendance</p>
      </div>

      <Tabs defaultValue="mark">
        <TabsList>
          <TabsTrigger value="mark">Mark Attendance</TabsTrigger>
          <TabsTrigger value="stats">Student Stats</TabsTrigger>
        </TabsList>

        <TabsContent value="mark" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Select Class & Date</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4 items-end">
                <div className="flex-1 max-w-xs">
                  <Label>Class</Label>
                  <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a class" />
                    </SelectTrigger>
                    <SelectContent>
                      {classes.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {selectedClassId && students.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <ClipboardCheck className="h-5 w-5" />
                    Attendance for {selectedDate}
                  </CardTitle>
                  <Button onClick={handleSaveAttendance} disabled={saving}>
                    <Save className="h-4 w-4 mr-2" />
                    {saving ? "Saving..." : "Save Attendance"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map((student) => (
                      <TableRow key={student.id}>
                        <TableCell className="font-medium">
                          {student.first_name} {student.last_name}
                        </TableCell>
                        <TableCell>{student.email}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {["present", "absent", "late"].map((status) => (
                              <Button
                                key={status}
                                size="sm"
                                variant={attendanceMap[student.id] === status ? "default" : "outline"}
                                className={
                                  attendanceMap[student.id] === status
                                    ? status === "present"
                                      ? "bg-green-600 hover:bg-green-700"
                                      : status === "absent"
                                      ? "bg-red-600 hover:bg-red-700"
                                      : "bg-yellow-600 hover:bg-yellow-700"
                                    : ""
                                }
                                onClick={() =>
                                  setAttendanceMap({ ...attendanceMap, [student.id]: status })
                                }
                              >
                                {status.charAt(0).toUpperCase() + status.slice(1)}
                              </Button>
                            ))}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {selectedClassId && students.length === 0 && (
            <Card>
              <CardContent className="py-8 text-center text-slate-500">
                No students enrolled in this class yet.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="stats" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Student Attendance Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-w-xs">
                <Label>Select Student</Label>
                <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a student" />
                  </SelectTrigger>
                  <SelectContent>
                    {allStudents.map((s) => (
                      <SelectItem key={s.id} value={String(s.id)}>
                        {s.first_name} {s.last_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {stats && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-sm text-slate-500">Total Days</p>
                    <p className="text-2xl font-bold">{stats.total_days}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-sm text-slate-500">Present</p>
                    <p className="text-2xl font-bold text-green-600">{stats.present_days}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-sm text-slate-500">Absent</p>
                    <p className="text-2xl font-bold text-red-600">{stats.absent_days}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-sm text-slate-500">Attendance %</p>
                    <p className={`text-2xl font-bold ${stats.attendance_percentage >= 75 ? "text-green-600" : "text-red-600"}`}>
                      {stats.attendance_percentage}%
                    </p>
                  </CardContent>
                </Card>
              </div>

              {studentHistory.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Attendance History</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Class</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {studentHistory.map((record) => (
                          <TableRow key={record.id}>
                            <TableCell>{record.date}</TableCell>
                            <TableCell>{record.class_name}</TableCell>
                            <TableCell>
                              <Badge variant={statusColor(record.status)}>
                                {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
