
import api from "../lib/api";

export const getDashboardData = async () => {
  const [
    tasks,
    exams,
    assignments,
    timetable,
    expenses,
    notes,
  ] = await Promise.all([
    api.get("/tasks"),
    api.get("/exams"),
    api.get("/assignments"),
    api.get("/timetable"),
    api.get("/expenses/dashboard"),
    api.get("/notes"),
  ]);

  return {
    tasks: tasks.data.data,
    exams: exams.data.data,
    assignments: assignments.data.data,
    timetable: timetable.data.timetables,
    expenses: expenses.data.data,
    notes: notes.data.data,
  };
};
