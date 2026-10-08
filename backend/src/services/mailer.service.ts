import nodemailer from 'nodemailer';
import path from 'path';

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '465', 10),
    secure: true,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

export const sendPasswordRecoveryEmail = async (to: string, resetLink: string) => {
    const mailOptions = {
        from: process.env.SMTP_FROM || '"Che gusan app" <no-reply@app-pizza.com>',
        to,
        subject: 'Recuperación de Contraseña - Che gusan app',
        html: `
            <!DOCTYPE html>
            <html lang="es">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Recuperación de Contraseña</title>
                <style>
                    body { margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f4f4f5; -webkit-font-smoothing: antialiased; }
                    .container { max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05); }
                    .header { background-color: #000000; padding: 30px 20px; text-align: center; }
                    .header img { max-width: 150px; height: auto; }
                    .content { padding: 40px 30px; text-align: center; color: #3f3f46; line-height: 1.6; }
                    .title { color: #18181b; font-size: 24px; font-weight: 700; margin-top: 0; margin-bottom: 20px; }
                    .text { font-size: 16px; margin-bottom: 24px; }
                    .button { display: inline-block; background-color: #E23744; color: #ffffff !important; text-decoration: none; font-weight: 700; font-size: 16px; padding: 14px 32px; border-radius: 50px; margin-bottom: 30px; transition: background-color 0.3s; }
                    .footer { padding: 20px 30px; text-align: center; font-size: 13px; color: #71717a; border-top: 1px solid #e4e4e7; background-color: #fafafa; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <img src="cid:logo" alt="Che gusan app">
                    </div>
                    <div class="content">
                        <h2 class="title">Recuperación de Contraseña</h2>
                        <p class="text">Hola,</p>
                        <p class="text">Recibimos una solicitud para restablecer la contraseña de tu cuenta en <strong>Che gusan app</strong>.</p>
                        <p class="text">Hacé clic en el botón de abajo para asignar una nueva contraseña. Por seguridad, este enlace expira en 1 hora.</p>
                        <a href="${resetLink}" class="button">Restablecer Contraseña</a>
                        <p class="text" style="font-size: 14px; color: #a1a1aa;">Si no solicitaste este cambio, podés ignorar este correo de forma segura.</p>
                    </div>
                    <div class="footer">
                        <p>Saludos,<br>El equipo de Che gusan app</p>
                    </div>
                </div>
            </body>
            </html>
        `,
        attachments: [
            {
                filename: 'logo-che-gusan-mail.png',
                path: path.join(__dirname, '../assets/logo-che-gusan-mail.png'),
                cid: 'logo' // se usa cid:logo en el src del img
            }
        ]
    };
    try {
        await transporter.sendMail(mailOptions);
        console.log(`[MAILER] Correo de recuperación enviado a ${to}`);
    } catch (error) {
        if (process.env.NODE_ENV !== 'test') {
            console.error('[MAILER] Error enviando correo de recuperacin:', error);
        }
        // No arrojamos el error para no romper el flujo principal si el SMTP falla en dev
    }
};

export const sendOrderConfirmationEmail = async (to: string, pdf: Buffer, orderId: string) => {
    const shortId = orderId.slice(0, 8).toUpperCase();
    const mailOptions = {
        from: process.env.SMTP_FROM || '"Che gusan app" <no-reply@app-pizza.com>',
        to,
        subject: `Comprobante de pago Nº ${shortId} - Che gusan app`,
        html: `
            <!DOCTYPE html>
            <html lang="es">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Comprobante de pago</title>
                <style>
                    body { margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f4f4f5; -webkit-font-smoothing: antialiased; }
                    .container { max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05); }
                    .header { background-color: #000000; padding: 30px 20px; text-align: center; }
                    .header img { max-width: 150px; height: auto; }
                    .content { padding: 40px 30px; text-align: center; color: #3f3f46; line-height: 1.6; }
                    .title { color: #18181b; font-size: 24px; font-weight: 700; margin-top: 0; margin-bottom: 20px; }
                    .text { font-size: 16px; margin-bottom: 24px; }
                    .badge { display: inline-block; background-color: #E23744; color: #ffffff !important; font-weight: 700; font-size: 14px; padding: 6px 16px; border-radius: 50px; letter-spacing: 0.05em; }
                    .footer { padding: 20px 30px; text-align: center; font-size: 13px; color: #71717a; border-top: 1px solid #e4e4e7; background-color: #fafafa; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <img src="cid:logo" alt="Che gusan app">
                    </div>
                    <div class="content">
                        <h2 class="title">¡Gracias por tu compra!</h2>
                        <span class="badge">Comprobante Nº ${shortId}</span>
                        <p class="text" style="margin-top: 24px;">Adjuntamos el comprobante de pago de tu pedido en formato PDF.</p>
                        <p class="text" style="font-size: 14px; color: #a1a1aa;">Podés imprimirlo o consultarlo desde <strong>Mis pedidos</strong> en cualquier momento.</p>
                    </div>
                    <div class="footer">
                        <p>Saludos,<br>El equipo de Che gusan app</p>
                    </div>
                </div>
            </body>
            </html>
        `,
        attachments: [
            {
                filename: `comprobante-${shortId}.pdf`,
                content: pdf,
                contentType: 'application/pdf',
            },
            {
                filename: 'logo-che-gusan-mail.png',
                path: path.join(__dirname, '../assets/logo-che-gusan-mail.png'),
                cid: 'logo',
            },
        ],
    };
    try {
        await transporter.sendMail(mailOptions);
        console.log(`[MAILER] Comprobante de pago ${shortId} enviado a ${to}`);
    } catch (error) {
        if (process.env.NODE_ENV !== 'test') {
            console.error('[MAILER] Error enviando comprobante de pago:', error);
        }
        // No arrojamos el error para no romper el flujo de creación del pedido si el SMTP falla.
    }
};
