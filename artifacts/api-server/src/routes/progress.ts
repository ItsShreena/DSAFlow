import { Router, type IRouter } from "express";
import {
  getProgressState,
  recordProblemRun,
  getCompletedLessons,
  markLessonCompleted,
} from "../services/progress-service";import { requireAuth } from "../middlewares/attach-user";

const router: IRouter = Router();

router.get("/progress", requireAuth, async (req, res) => {
  const state = await getProgressState(req.user!.id);
  res.status(200).json(state);
});

router.post("/progress/runs", requireAuth, async (req, res) => {
  const { problemId, passed } = req.body ?? {};
  if (typeof problemId !== "string" || !problemId.trim() || typeof passed !== "boolean") {
    res.status(400).json({ error: "INVALID_INPUT", message: "problemId (string) and passed (boolean) are required." });
    return;
  }
  const state = await recordProblemRun(req.user!.id, problemId, passed);
  res.status(200).json(state);
});
router.get("/progress/lessons", requireAuth, async (req, res) => {
  const lessons = await getCompletedLessons(req.user!.id);
  res.status(200).json(lessons);
});

router.post("/progress/lessons/complete", requireAuth, async (req, res) => {
  const { topicId, lessonId } = req.body ?? {};

  if (
    typeof topicId !== "string" ||
    !topicId.trim() ||
    typeof lessonId !== "string" ||
    !lessonId.trim()
  ) {
    res.status(400).json({
      error: "INVALID_INPUT",
      message: "topicId and lessonId are required.",
    });
    return;
  }

  const lessons = await markLessonCompleted(
    req.user!.id,
    topicId.trim(),
    lessonId.trim(),
  );

  res.status(200).json(lessons);
});
export default router;
