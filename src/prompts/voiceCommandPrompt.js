export const getVoiceCommandPrompt = (command, furnitureList) => {
  const furnitureInfo = furnitureList.map(f => 
    `- ${f.analysis.selectedModel} (ID: ${f.id})`
  ).join('\n');

  return `You are a voice command parser for a 3D interior design application. Parse the user's voice command and extract the action they want to perform on furniture.

AVAILABLE FURNITURE IN SCENE:
${furnitureInfo || 'No furniture in scene'}

AVAILABLE ACTIONS:
1. SCALE - Change the size of furniture (scale value between 0.1 and 3.0)
2. ROTATE - Rotate furniture (degrees 0-360, or relative like "90 degrees left")
3. MOVE - Move furniture to a position (x, z coordinates)
4. HEIGHT - Change vertical position (y coordinate, 0-3 meters)
5. DELETE - Remove furniture from scene
6. SELECT - Select a specific piece of furniture

COMMAND EXAMPLES:
- "Make the chair bigger" → scale chair to 1.5
- "Scale the table to 0.8" → scale table to 0.8
- "Rotate the chair 180 degrees" → rotate chair to 180°
- "Turn the table 90 degrees right" → rotate table +90° from current
- "Move the chair to the left" → move chair x: -2
- "Raise the table up" → increase table y position
- "Delete the chair" → remove chair
- "Select the table" → select table for editing

USER COMMAND: "${command}"

RESPONSE FORMAT (JSON only, no markdown):
{
  "action": "scale" | "rotate" | "move" | "height" | "delete" | "select" | "unknown",
  "target": "chair" | "table" | "furniture name" | "selected",
  "value": number or object with x/y/z,
  "relative": true/false (for relative changes like "bigger" or "rotate left"),
  "confidence": 0-100,
  "message": "Human-readable confirmation message"
}

RULES:
1. If command is ambiguous, use "selected" as target (acts on currently selected furniture)
2. For relative commands like "bigger", "smaller", use relative: true and suggest a multiplier
3. For "rotate left/right", convert to relative degrees (+90 or -90)
4. If furniture name not found, suggest closest match or use "selected"
5. Always include a friendly confirmation message
6. If command is unclear, set action to "unknown" and explain why

Parse the command now:`;
};

// Made with Bob
