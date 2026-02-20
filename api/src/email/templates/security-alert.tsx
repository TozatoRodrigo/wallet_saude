import { Body, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components';
import * as React from 'react';

interface SecurityAlertEmailProps {
  name: string;
  message: string;
}

export function SecurityAlertEmail({ name, message }: SecurityAlertEmailProps) {
  return (
    <Html lang="pt-BR">
      <Head />
      <Preview>Alerta de segurança — PHR Saúde</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Heading style={styles.heading}>Alerta de segurança</Heading>
          <Text style={styles.text}>
            Olá, <strong>{name}</strong>!
          </Text>
          <Section style={styles.box}>
            <Text style={styles.message}>{message}</Text>
          </Section>
          <Text style={styles.smallText}>
            Se não foi você, altere sua senha imediatamente e entre em contato com o suporte.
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
  box: { backgroundColor: '#fef3c7', borderRadius: '8px', padding: '16px', margin: '16px 0' },
  message: { color: '#92400e', fontSize: '15px', margin: '0' },
  smallText: { color: '#6b7280', fontSize: '14px', margin: '0 0 8px' },
  footer: { color: '#6b7280', fontSize: '14px', textAlign: 'center' as const, margin: '32px 0 0' },
};
