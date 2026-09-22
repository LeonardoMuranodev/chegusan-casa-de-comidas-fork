import nodemailer from 'nodemailer';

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
        from: process.env.SMTP_FROM || '"App Pizza" <no-reply@app-pizza.com>',
        to,
        subject: 'Recuperación de Contraseña - App Pizza',
        html: `
            <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                <h2 style="color: #E23744;">Recuperación de Contraseña</h2>
                <p>Hola,</p>
                <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta.</p>
                <p>Haz clic en el botón de abajo para asignar una nueva contraseña. Este enlace expira en 1 hora.</p>
                <a href="${resetLink}" style="display: inline-block; padding: 10px 20px; background-color: #E23744; color: #fff; text-decoration: none; border-radius: 5px; margin-top: 10px; margin-bottom: 20px;">Restablecer Contraseña</a>
                <p>Si no solicitaste este cambio, puedes ignorar este correo de forma segura.</p>
                <p>Saludos,<br/>El equipo de App Pizza</p>
            </div>
        `,
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`[MAILER] Correo de recuperación enviado a ${to}`);
    } catch (error) {
        console.error('[MAILER] Error enviando correo de recuperación:', error);
        // No arrojamos el error para no romper el flujo principal si el SMTP falla en dev
    }
};
