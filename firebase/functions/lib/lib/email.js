"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.senderEmail = exports.sendgridApiKey = void 0;
exports.sendInviteEmail = sendInviteEmail;
exports.generateTemporaryPassword = generateTemporaryPassword;
const mail_1 = __importDefault(require("@sendgrid/mail"));
const params_1 = require("firebase-functions/params");
exports.sendgridApiKey = (0, params_1.defineSecret)('SENDGRID_API_KEY');
exports.senderEmail = (0, params_1.defineSecret)('SENDER_EMAIL');
async function sendInviteEmail(params) {
    const { toEmail, patientName, temporaryPassword } = params;
    mail_1.default.setApiKey(exports.sendgridApiKey.value());
    const msg = {
        to: toEmail,
        from: exports.senderEmail.value(),
        subject: 'ברוך הבא - פרטי כניסה לאפליקציית הפיזיותרפיה שלך',
        html: `
      <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #1a73e8;">ברוך הבא, ${patientName}!</h2>
        <p>המטפל שלך יצר עבורך חשבון באפליקציית ניהול הטיפול הפיזיותרפי.</p>
        <p>פרטי הכניסה שלך:</p>
        <div style="background: #f5f5f5; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p><strong>אימייל:</strong> ${toEmail}</p>
          <p><strong>סיסמה זמנית:</strong> ${temporaryPassword}</p>
        </div>
        <p style="color: #e53935;"><strong>חשוב:</strong> אנא שנה את הסיסמה שלך לאחר הכניסה הראשונה.</p>
        <p>הורד את האפליקציה והתחבר עם הפרטים הנ"ל.</p>
        <hr />
        <p style="font-size: 12px; color: #999;">אם קיבלת הודעה זו בטעות, אנא התעלם ממנה.</p>
      </div>
    `,
    };
    await mail_1.default.send(msg);
}
function generateTemporaryPassword() {
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let password = '';
    for (let i = 0; i < 10; i++) {
        password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
}
//# sourceMappingURL=email.js.map