import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components';
import * as React from 'react';

interface AccountConfirmationEmailProps {
  name: string;
  confirmationUrl: string;
}

export function AccountConfirmationEmail({ name, confirmationUrl }: AccountConfirmationEmailProps) {
  return (
    <Html lang="pt-BR">
      <Head />
      <Preview>Confirme seu cadastro no PHR Saúde</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Heading style={styles.heading}>Confirme seu cadastro</Heading>
          <Text style={styles.text}>
            Olá, <strong>{name}</strong>!
          </Text>
          <Text style={styles.text}>
            Você criou uma conta no <strong>PHR Saúde</strong>. Para ativá-la, clique no botão
            abaixo:
          </Text>
          <Section style={styles.buttonSection}>
            <Button style={styles.button} href={confirmationUrl}>
              Confirmar minha conta
            </Button>
          </Section>
          <Text style={styles.smallText}>
            Este link expira em <strong>24 horas</strong>. Se você não criou esta conta, ignore
            este e-mail.
          </Text>
          <Text style={styles.smallText}>
            Caso o botão não funcione, copie e cole no navegador:{' '}
            <Link href={confirmationUrl} style={styles.link}>
              {confirmationUrl}
            </Link>
          </Text>
          <Text style={styles.footer}>PHR Saúde — Seus documentos de saúde organizados e seguros.</Text>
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
    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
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
  smallText: { color: '#6b7280', fontSize: '14px', lineHeight: 1.5, margin: '0 0 8px' },
  link: { color: '#1565C0', fontSize: '12px' },
  footer: { color: '#6b7280', fontSize: '14px', textAlign: 'center' as const, margin: '32px 0 0' },
};
