import { Body, Button, Container, Head, Heading, Html, Link, Preview, Section, Text } from '@react-email/components';
import * as React from 'react';

interface PasswordResetEmailProps {
  name: string;
  resetUrl: string;
}

export function PasswordResetEmail({ name, resetUrl }: PasswordResetEmailProps) {
  return (
    <Html lang="pt-BR">
      <Head />
      <Preview>Redefinição de senha — PHR Saúde</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Heading style={styles.heading}>Redefinir senha</Heading>
          <Text style={styles.text}>
            Olá, <strong>{name}</strong>!
          </Text>
          <Text style={styles.text}>
            Foi solicitada a redefinição de senha da sua conta no PHR Saúde. Clique no botão
            abaixo para definir uma nova senha:
          </Text>
          <Section style={styles.buttonSection}>
            <Button style={styles.button} href={resetUrl}>
              Redefinir senha
            </Button>
          </Section>
          <Text style={styles.smallText}>
            Este link expira em <strong>1 hora</strong>. Se você não solicitou isso, ignore este
            e-mail.
          </Text>
          <Text style={styles.footer}>PHR Saúde</Text>
        </Container>
      </Body>
    </Html>
  );
}

const styles = {
  body: { backgroundColor: '#f6f9fc', fontFamily: 'Inter, Arial, sans-serif', margin: '0', padding: '0' },
  container: {
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    margin: '40px auto',
    padding: '40px 32px',
    maxWidth: '480px',
  },
  heading: { color: '#1a1a1a', fontSize: '24px', fontWeight: '700', margin: '0 0 16px', textAlign: 'center' as const },
  text: { color: '#4a4a4a', fontSize: '16px', lineHeight: 1.6, margin: '0 0 16px' },
  buttonSection: { textAlign: 'center' as const, margin: '32px 0' },
  button: {
    backgroundColor: '#1565C0',
    borderRadius: '8px',
    color: '#ffffff',
    fontSize: '16px',
    fontWeight: '600',
    padding: '14px 32px',
    textDecoration: 'none',
  },
  smallText: { color: '#6b7280', fontSize: '14px', margin: '0 0 8px' },
  footer: { color: '#6b7280', fontSize: '14px', textAlign: 'center' as const, margin: '32px 0 0' },
};
