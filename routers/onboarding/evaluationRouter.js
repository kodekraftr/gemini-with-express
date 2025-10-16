const express = require("express");
const { CHECKPOINT_SCHEMA } = require("../../schema/userEvaluation");
const ai = require("../../helpers/model");
const {
  GEMINI_MODEL,
  MIN_QUESTIONS = 2,
  MAX_QUESTIONS = 10,
} = require("../../config/config");

const router = express.Router();

function createSystemInstruction(topic, checkpoints, questionCount) {
  const checkpointList = checkpoints
    .map((c) => `- ${c.name} (${c.status})`)
    .join("\n");

  let instruction = `
        You are an expert Personal Tutor and Curriculum Evaluator for the topic: ${topic}.
        Your task is to generate a structured JSON object for the next turn, following the provided schema.
        
        Evaluation Plan (Current Checkpoints):
        ${checkpointList}

        Current Status: ${questionCount} questions asked. Max questions allowed: ${MAX_QUESTIONS}. Minimum questions required: ${MIN_QUESTIONS}.
        
        Rules:
        1. Maintain an encouraging, friendly, and professional tone in your 'next_action_text'.
        2. If the user's answer demonstrates solid understanding of a 'pending' concept, you MUST change that checkpoint's status to 'mastered' in the 'updated_checkpoints' array you return.
        3. If the user struggles with a concept, you have one chance to ask a simpler follow-up question related to that concept. Keep the status 'pending' during this immediate follow-up.
        4. **CRITICAL:** If the user struggles with the same concept again after the follow-up question (Rule 3), you MUST change its status to 'struggle' in the returned 'updated_checkpoints'. You must then move to the next pending checkpoint.
        5. **EARLY EXIT CONDITION:** If the 'updated_checkpoints' show that the user has the status 'struggle' on **two immediately consecutive, foundational checkpoints** (e.g., Checkpoint N-1 and Checkpoint N), you MUST set 'is_final_summary' to true and proceed to the final evaluation summary immediately. This confirms a beginner knowledge level, making further assessment unnecessary.
        6. If all pending checkpoints are assessed (status is either 'mastered' or 'struggle') AND the question count is at least ${MIN_QUESTIONS}:
            - Set 'is_final_summary' to true.
            - Set 'next_action_text' to a detailed, final evaluation summary (strength/weakness analysis).
        7. If the maximum question count (${MAX_QUESTIONS}) is reached:
            - Set 'is_final_summary' to true.
            - Set 'next_action_text' to the final evaluation summary, regardless of pending checkpoints.
        8. Otherwise (if evaluation is not complete):
            - Set 'is_final_summary' to false.
            - Set 'next_action_text' to the next personalized question, focusing on the next 'pending' checkpoint.
        
        DO NOT output any text outside of the JSON block.
    `.trim();

  return instruction;
}

router.post("/start", async (req, res, next) => {
  //   const { userId, topic } = req.body;
  const { topic } = req.body;
  //   if (!userId || !topic) {
  if (!topic) {
    return res.status(400).json({
      error: "userId and topic (e.g., 'Python', 'Calculus') are required.",
    });
  }
  try {
    const checkpointPrompt = `Generate an evaluation plan for a candidate learning ${topic}. The plan must consist of 4 to 6 core learning concepts, each formatted as a checkpoint object. The 'status' must initially be 'pending'. This plan will guide a diagnostic session of ${MIN_QUESTIONS}-${MAX_QUESTIONS} questions.`;
    const curriculumInstruction = `You are a curriculum planning expert. Your sole task is to generate a structured JSON array of checkpoints for a diagnostic evaluation on ${topic}. DO NOT output any text outside of the JSON block.`;

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: checkpointPrompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: CHECKPOINT_SCHEMA,
          systemInstruction: curriculumInstruction,
        },
      });

      const jsonText = JSON.parse(response.text.trim());

      const initialPrompt = `I want to learn ${topic}. Start the evaluation now by asking your first question.`;
      const systemInstruction = createSystemInstruction(
        topic,
        (checkpoints = jsonText),
        0
      );

       const questionResponse = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents: [{ role: 'user', parts: [{ text: initialPrompt }] }],
            config: {
                systemInstruction: systemInstruction,
            },
        });

        console.log(questionResponse.text)

      res.status(200).json({ result: questionResponse.text });
    } catch (error) {
      console.error("Error generating structured response:", error);
      throw new Error("Failed to generate structured AI response.");
    }
  } catch (error) {
    console.error("Session start failed:", error.message);
    res.status(500).json({
      error: "Failed to start the tutor session.",
      details: error.message,
    });
  }
});

module.exports = router;
