import nodemailer from "nodemailer";
import { EMAIL, PRODUCAO } from "./config.js";

let transporter = null;

function getTransporter() {
  if (!transporter) {
    const auth = { user: EMAIL.user, pass: EMAIL.pass };
    transporter = EMAIL.host
      ? nodemailer.createTransport({ host: EMAIL.host, port: EMAIL.port, secure: EMAIL.secure, auth })
      : nodemailer.createTransport({ service: "gmail", auth });
  }
  return transporter;
}

/**
 * Envia um e-mail. Sem EMAIL_USER/EMAIL_PASS configurados, só avisa no terminal.
 * textoConsole (ex: link de redefinição) só aparece no terminal fora de produção.
 */
export async function enviarEmail({ to, subject, html, textoConsole }) {
  const mostrar = () => textoConsole && !PRODUCAO && console.log(`   ${textoConsole}`);

  if (!EMAIL.user || !EMAIL.pass) {
    console.log(`📧 [e-mail não configurado] Para: ${to} | ${subject}`);
    mostrar();
    return false;
  }
  try {
    await getTransporter().sendMail({ from: EMAIL.user, to, subject, html });
    return true;
  } catch (err) {
    console.error("❌ Falha ao enviar e-mail:", err.message);
    mostrar();
    return false;
  }
}
