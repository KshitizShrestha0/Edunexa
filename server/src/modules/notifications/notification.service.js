
import Notification from "./notification.model.js";

const createNotification = async ({
  user,
  title,
  message,
  type = "general",
  link = ""
}) => {
  return Notification.create({
    user,
    title,
    message,
    type,
    link
  });
};

export default createNotification;
