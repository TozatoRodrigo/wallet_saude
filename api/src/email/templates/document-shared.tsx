import { Body, Container, Head, Heading, Html, Link, Preview, Section, Text } from '@react-email/components';
import * as React from 'react';

interface DocumentSharedEmailProps {
  name: string;
  documentTitle: string;
  shareUrl: string;
  expiresAt: string;
}

export function DocumentSharedEmail({ name, documentTitle, shareUrl, expiresAt }: DocumentSharedEmailProps) {
  return (
    <Html lang="pt-BR">
      <Head />
      <Preview>Documento compartilhado — PHR Saúde</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Heading style={styles.heading}>Documento compartilhado</Heading>
          <Text style={styles.text}>
            Olá, <strong>{name}</strong>!
          </Text>
          <Text style={styles.text}>
            Você compartilhou o documento <strong>{documentTitle}</strong> através do PHR Saúde.
          </Text>
          <Section style={styles.box}>
            <Text style={styles.label}>Link de compartilhamento:</Text>
            <Link href={shareUrl} style={styles.link}>
              {shareUrl}
            </Link>
            <Text style={styles.smallText}>Válido até: {expiresAt}</Text>
          </Section>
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
  box: { backgroundColor: '#f3f4f6', borderRadius: '8px', padding: '16px', margin: '16px 0' },
  label: { color: '#6b7280', fontSize: '12px', margin: '0 0 4px' },
  link: { color: '#1565C0', fontSize: '14px', wordBreak: 'break-all' as const },
  smallText: { color: '#6b7280', fontSize: '12px', margin: '8px 0 0' },
  footer: { color: '#6b7280', fontSize: '14px', textAlign: 'center' as const, margin: '32px 0 0' },
};
