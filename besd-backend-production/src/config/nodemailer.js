const sgMail = require('@sendgrid/mail');
const logger = require("./logger");
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

const sendEmail = async (to, subject, text) => {
  try {
    const mailOptions = {
      from: process.env.FROM_EMAIL,
      to,
      subject,
      text,
    };
    const info = await sgMail.send(mailOptions);
    logger.info(info.messageId);
    return info;
  } catch (error) {
    return logger.error(error.message);
  }
};

module.exports = sendEmail;