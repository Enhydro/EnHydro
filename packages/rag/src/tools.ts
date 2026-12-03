// The search_knowledge_base tool schema, offered in project chats. The project's documents are
// already in each turn's context (budgeted by the document engine); this lets the model look up
// more passages with its own wording. The OpenAI-style schema works with llama-server tool calling
// and remote providers.

export const SEARCH_KB_TOOL = {
  type: 'function' as const,
  function: {
    name: 'search_knowledge_base',
    description:
      "Search the current project's knowledge-base documents for passages relevant to the user's question. Cite passages by their [S#] tag.",
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'What to look up in the knowledge base.' },
      },
      required: ['query'],
    },
  },
};
