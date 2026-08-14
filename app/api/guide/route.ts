import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getOrCreateUser } from "@/lib/db/user";
import {
  createPromptGuide,
  addPromptMessage,
  getPromptGuide,
  updatePromptMessage,
  completePromptGuide,
} from "@/lib/db/prompt-guide";
import {
  analyzePrompt,
  buildContextFromAnswers,
  buildPromptWithContext,
} from "@/lib/ai/prompt-guide";

// POST /api/guide - Start or continue a prompt guide conversation
export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { guideId, prompt, answer, questionIndex } = body;

  const user = await getOrCreateUser({ clerkId: userId, email: "" });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  // Start a new guide
  if (!guideId && prompt) {
    const guide = await createPromptGuide({
      userId: user.id,
      projectId: body.projectId,
      title: prompt.slice(0, 100),
    });

    // Add user's initial message
    await addPromptMessage(guide.id, {
      role: "user",
      content: prompt,
    });

    // Analyze the prompt
    const analysis = await analyzePrompt(prompt);

    if (!analysis.needsClarification) {
      // Ready to build
      await completePromptGuide(guide.id, {
        prompt,
        answers: [],
      });
      return NextResponse.json({
        guideId: guide.id,
        status: "ready",
        prompt,
        summary: analysis.summary,
      });
    }

    // Ask questions
    const firstQuestion = analysis.questions[0];
    await addPromptMessage(guide.id, {
      role: "question",
      content: analysis.summary || "I have a few questions to build this perfectly:",
      options: analysis.questions.map((q) => ({
        label: q.question,
        value: JSON.stringify(q),
      })),
    });

    return NextResponse.json({
      guideId: guide.id,
      status: "questioning",
      summary: analysis.summary,
      questions: analysis.questions,
    });
  }

  // Continue an existing guide
  if (guideId && answer !== undefined) {
    const guide = await getPromptGuide(guideId);
    if (!guide) {
      return NextResponse.json({ error: "Guide not found" }, { status: 404 });
    }

    // Find the question message and record the answer
    const questionMsg = guide.messages.find(
      (m) => m.role === "question" && m.position === questionIndex,
    );
    if (questionMsg) {
      await updatePromptMessage(questionMsg.id, { answer });
    }

    // Add user's answer
    await addPromptMessage(guide.id, {
      role: "user",
      content: answer,
    });

    // Collect all previous Q&A
    const allMessages = [...guide.messages, { role: "user", content: answer }];
    const qaPairs: Array<{ question: string; answer: string }> = [];
    for (let i = 0; i < allMessages.length; i++) {
      if (allMessages[i].role === "question") {
        const nextMsg = allMessages[i + 1];
        if (nextMsg?.role === "user") {
          qaPairs.push({
            question: allMessages[i].content,
            answer: nextMsg.content,
          });
        }
      }
    }

    const context = buildContextFromAnswers(qaPairs);

    // Re-analyze with context
    const originalMsg = guide.messages.find((m) => m.role === "user");
    if (!originalMsg) {
      return NextResponse.json({ error: "Original prompt not found" }, { status: 500 });
    }

    const analysis = await analyzePrompt(originalMsg.content, context);

    if (!analysis.needsClarification) {
      const fullPrompt = buildPromptWithContext(originalMsg.content, context);
      await completePromptGuide(guide.id, {
        prompt: fullPrompt,
        answers: qaPairs,
      });
      return NextResponse.json({
        guideId: guide.id,
        status: "ready",
        prompt: fullPrompt,
        summary: "All questions answered. Ready to build!",
      });
    }

    // More questions needed
    const nextQuestion = analysis.questions.find(
      (q) => !qaPairs.some((qa) => qa.question === q.question),
    );

    if (!nextQuestion) {
      // No new questions, proceed with build
      const fullPrompt = buildPromptWithContext(originalMsg.content, context);
      await completePromptGuide(guide.id, {
        prompt: fullPrompt,
        answers: qaPairs,
      });
      return NextResponse.json({
        guideId: guide.id,
        status: "ready",
        prompt: fullPrompt,
        summary: analysis.summary,
      });
    }

    await addPromptMessage(guide.id, {
      role: "question",
      content: analysis.summary || "",
      options: analysis.questions.map((q) => ({
        label: q.question,
        value: JSON.stringify(q),
      })),
    });

    return NextResponse.json({
      guideId: guide.id,
      status: "questioning",
      summary: analysis.summary,
      questions: [nextQuestion],
    });
  }

  return NextResponse.json({ error: "Invalid request" }, { status: 400 });
}

// GET /api/guide?id=xxx - Get guide status
export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const guideId = searchParams.get("id");
  if (!guideId) {
    return NextResponse.json({ error: "Guide ID required" }, { status: 400 });
  }

  const guide = await getPromptGuide(guideId);
  if (!guide) {
    return NextResponse.json({ error: "Guide not found" }, { status: 404 });
  }

  return NextResponse.json(guide);
}
