
import {
  getConversation,
} from "./message.service.js";

export const getMessages = async (req, res) => {
  try {
    const { userId: otherUserId } = req.params;
    const userId = req.user.userId;

    const messages = await getConversation({
      userId,
      otherUserId,
    });

    return res.status(200).json({
      success: true,
      count: messages.length,
      messages: messages.reverse(),
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Could not load messages",
    });
  }
};
