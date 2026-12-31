package com.novabank.auth.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;
    private final String fromEmail;
    private final boolean mailEnabled;
    private final String frontendBaseUrl;

    public EmailService(
            JavaMailSender mailSender,
            @Value("${novabank.auth.from-email:no-reply@novabank.local}") String fromEmail,
            @Value("${novabank.auth.mail-enabled:true}") boolean mailEnabled,
            @Value("${novabank.auth.frontend-base-url:http://localhost:3000}") String frontendBaseUrl
    ) {
        this.mailSender = mailSender;
        this.fromEmail = fromEmail;
        this.mailEnabled = mailEnabled;
        this.frontendBaseUrl = frontendBaseUrl;
    }

    public void sendVerificationEmail(String to, String firstName, String rawToken) {
        String link = frontendBaseUrl + "/verify-email?token=" + rawToken;
        String body = """
                Hi %s,

                Welcome to NovaBank! Please verify your email address by clicking the link below:

                %s

                This link expires in 24 hours.

                If you did not create this account, you can safely ignore this email.
                """.formatted(firstName, link);
        sendEmail(to, "Verify your NovaBank account", body);
    }

    public void sendPasswordResetEmail(String to, String firstName, String rawToken) {
        String link = frontendBaseUrl + "/reset-password?token=" + rawToken;
        String body = """
                Hi %s,

                We received a request to reset your NovaBank password. Use the link below:

                %s

                This link expires in 1 hour.

                If you did not request a password reset, please ignore this email.
                """.formatted(firstName, link);
        sendEmail(to, "Reset your NovaBank password", body);
    }

    public void sendGenericNotification(String to, String subject, String body) {
        sendEmail(to, subject, body);
    }

    private void sendEmail(String to, String subject, String body) {
        if (!mailEnabled) {
            log.info("Mail disabled; skipping email to={} subject={}", to, subject);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
            log.info("Sent email subject='{}'", subject);
        } catch (Exception ex) {
            log.warn("Failed to deliver email via SMTP (subject='{}'): {}", subject, ex.getMessage());
        }
    }
}
