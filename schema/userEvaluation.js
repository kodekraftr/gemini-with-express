const CHECKPOINT_SCHEMA = {
    type: "ARRAY",
    description: "A list of learning objectives to evaluate the user on.",
    items: {
        type: "OBJECT",
        properties: {
            "id": { "type": "INTEGER", "description": "Unique index for the checkpoint, starting from 1." },
            "name": { "type": "STRING", "description": "A specific concept or skill to be evaluated (e.g., 'Function Definitions', 'Data Structures', 'Error Handling')." },
            "status": { 
                "type": "STRING", 
                "description": "Must be 'pending' initially. Updated to 'mastered' (good answer) or 'struggle' (bad answer) by the AI.",
                "enum": ["pending", "mastered", "struggle"] 
            }
        },
        required: ["id", "name", "status"]
    }
};

const TURN_RESPONSE_SCHEMA = {
    type: "OBJECT",
    description: "The complete structured response for a single tutor turn.",
    properties: {
        "next_action_text": { "type": "STRING", "description": "The tutor's next question, feedback, or the final evaluation summary." },
        "updated_checkpoints": CHECKPOINT_SCHEMA,
        "is_final_summary": { "type": "BOOLEAN", "description": "True if this is the final evaluation summary, false otherwise. AI MUST set this based on evaluation rules." }
    },
    required: ["next_action_text", "updated_checkpoints", "is_final_summary"]
};

module.exports = {CHECKPOINT_SCHEMA,TURN_RESPONSE_SCHEMA}