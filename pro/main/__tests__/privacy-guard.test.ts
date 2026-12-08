import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { redactImageBoxes, redactText } from '../security/privacy-guard'

describe('privacy-guard', () => {
  it('redacts API keys, tokens, emails, phones, connection URLs, and user paths', () => {
    const sample = [
      'OPENAI=sk-proj-1234567890abcdef123456',
      'GITHUB=ghp_1234567890abcdef1234567890',
      'URL=postgres://admin:supersecret@db.internal:5432/app',
      'Email: alice@example.com, Phone: 415-555-0199',
      'Path: C:\\Users\\Alice\\Documents\\notes.txt',
      'Unix: /home/alice/.ssh/id_rsa'
    ].join('\n')

    const res = redactText(sample)
    expect(res.totalRedactions).toBeGreaterThanOrEqual(6)
    expect(res.redacted).not.toContain('sk-proj-1234567890abcdef123456')
    expect(res.redacted).not.toContain('ghp_1234567890abcdef1234567890')
    expect(res.redacted).not.toContain('supersecret')
    expect(res.redacted).not.toContain('alice@example.com')
    expect(res.redacted).not.toContain('415-555-0199')
    expect(res.redacted).not.toContain('C:\\Users\\Alice')
    expect(res.redacted).not.toContain('/home/alice')
    expect(res.redacted).toContain('[REDACTED_API_KEY]')
    expect(res.redacted).toContain('[REDACTED_TOKEN]')
    expect(res.redacted).toContain('[REDACTED_EMAIL]')
    expect(res.redacted).toContain('[REDACTED_PHONE]')
    expect(res.redacted).toContain('C:\\Users\\[USER]')
    expect(res.redacted).toContain('/home/[USER]')
  })

  it('leaves clean text untouched with zero findings', () => {
    const clean = 'Hello world! Today we shipped v1.2.3 of EnHydro.'
    const res = redactText(clean)
    expect(res.totalRedactions).toBe(0)
    expect(res.findings).toEqual([])
    expect(res.redacted).toBe(clean)
  })

  it('redacts secret assignments inside nonsecret values and short quoted secrets without over-counting', () => {
    const sample = [
      'note: password=abcd',
      'secret="xy", password="real_secret_value"',
      'api_key="foo\\"bar", label=plain_text',
      "password='C:\\'",
      'username="alice_dev"'
    ].join('\n')

    const res = redactText(sample)
    expect(res.redacted).not.toContain('abcd')
    expect(res.redacted).not.toContain('"xy"')
    expect(res.redacted).not.toContain('real_secret_value')
    expect(res.redacted).not.toContain('foo\\"bar')
    expect(res.redacted).not.toContain('bar"')
    expect(res.redacted).not.toContain("C:\\")
    expect(res.redacted).toContain('note: password=[REDACTED]')
    expect(res.redacted).toContain('secret="[REDACTED]", password="[REDACTED]"')
    expect(res.redacted).toContain('api_key="[REDACTED]", label=plain_text')
    expect(res.redacted).toContain("password='[REDACTED]'")
    expect(res.redacted).toContain('username="alice_dev"')
    expect(res.findings).toEqual([{ kind: 'Secret assignment', count: 5 }])
    expect(res.totalRedactions).toBe(5)
  })

  it('blacks out bounding boxes on an image via sharp', async () => {
    const whitePng = await sharp({
      create: {
        width: 120,
        height: 60,
        channels: 3,
        background: { r: 255, g: 255, b: 255 }
      }
    })
      .png()
      .toBuffer()

    const out = await redactImageBoxes(whitePng, [{ x: 10, y: 10, width: 40, height: 20 }])
    const meta = await sharp(out).metadata()
    expect(meta.width).toBe(120)
    expect(meta.height).toBe(60)

    // Sample pixel inside the redacted box (20, 20) should be #09090b (9, 9, 11)
    const raw = await sharp(out).raw().toBuffer()
    const channels = meta.channels ?? 3
    const insideIdx = (20 * 120 + 20) * channels
    expect(raw[insideIdx]).toBe(9)
    expect(raw[insideIdx + 1]).toBe(9)
    expect(raw[insideIdx + 2]).toBe(11)

    const outsideIdx = (5 * 120 + 5) * channels
    expect(raw[outsideIdx]).toBe(255)
    expect(raw[outsideIdx + 1]).toBe(255)
    expect(raw[outsideIdx + 2]).toBe(255)
  })
})
