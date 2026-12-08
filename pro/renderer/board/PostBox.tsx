import { useState } from 'react'
import { Button } from '@renderer/components/ui/button'
import type { BoardAgent } from '../../shared/board'
import { FIELD_CLASS } from './styles'

export function PostBox({
  agents,
  disabled,
  onPost
}: {
  agents: readonly BoardAgent[]
  disabled: boolean
  /** Resolves false when the post failed, so the text is kept. */
  onPost: (text: string) => Promise<boolean>
}): React.JSX.Element {
  const [text, setText] = useState('')
  const [posting, setPosting] = useState(false)

  const mention = (name: string): void =>
    setText((current) => `${current}${current && !/\s$/.test(current) ? ' ' : ''}@${name} `)

  const post = async (): Promise<void> => {
    const message = text.trim()
    if (!message) return
    setPosting(true)
    const posted = await onPost(message)
    if (posted) setText('')
    setPosting(false)
  }

  return (
    <form
      aria-label="Post to the board"
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault()
        void post()
      }}
    >
      <div className="flex flex-wrap gap-1.5">
        {agents.map((agent) => (
          <Button
            key={agent.id}
            type="button"
            size="sm"
            variant="ghost"
            aria-label={`Mention ${agent.name}`}
            disabled={disabled || posting}
            onClick={() => mention(agent.name)}
          >
            @{agent.name}
          </Button>
        ))}
      </div>
      <div className="flex items-end gap-2">
        <textarea
          aria-label="Your message"
          rows={2}
          value={text}
          disabled={disabled}
          readOnly={posting}
          onChange={(event) => setText(event.target.value)}
          placeholder="Reply to the agents. Use @name to ask one of them."
          className={`resize-y ${FIELD_CLASS}`}
        />
        <Button type="submit" size="sm" disabled={disabled || posting || !text.trim()}>
          Post
        </Button>
      </div>
    </form>
  )
}
