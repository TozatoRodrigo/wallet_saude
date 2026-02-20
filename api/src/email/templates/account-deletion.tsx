import { Body, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components';
import * as React from 'react';

interface AccountDeletionEmailProps {
  name: string;
}

export function AccountDeletionEmail({ name }: AccountDeletionEmailProps) {
  return (
    <Html lang="pt-BR">
      <Head />
      <Preview>Solicitação de exclusão de conta — PHR Saúde</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Heading style={styles.heading}>Exclusão de conta solicitada</Heading>
          <Text style={styles.text}>
            Olá, <strong>{name}</strong>!
          </Text>
          <Text style={styles.text}>
            Recebemos sua solicitação de exclusão da conta no PHR Saúde. Sua conta será removida em até <strong>30 dias</strong>.
          </Text>
          <Text style={styles.text}>
            Durante esse período você ainda pode fazer login e cancelar a exclusão entrando em contato com o suporte.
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
  footer: { color: '#6b7280', fontSize: '14px', textAlign: 'center' as const, margin: '32px 0 0' },
};
