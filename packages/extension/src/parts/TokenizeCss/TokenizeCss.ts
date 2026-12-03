import type { CssToken } from '../CssToken/CssToken.ts'
import * as TokenType from '../CssTokenType/CssTokenType.ts'
import * as TokenizerState from '../TokenizerState/TokenizerState.ts'

// Recover at a newline while an import's semicolon is still being typed.
const RE_IMPORT = /^@import\b(?:"[^"\n]*"|'[^'\n]*'|[^;\n'"{}])*;?/i
const RE_SELECTOR = /^(?:#[\w-]+|[.a-zA-Z\d]+|:[a-zA-Z-]+)/
const RE_WHITESPACE = /^[ \t]+/
const RE_CURLY_OPEN = /^{/
const RE_CURLY_CLOSE = /^}/
const RE_PROPERTY_NAME = /^[a-zA-Z\d-]+/
const RE_COLON = /^:/
const RE_PROPERTY_VALUE = /^[^\n;]+/
const RE_SEMICOLON = /^;/
const RE_NEW_LINE = /^\n/

export const tokenizeCss = (text: string) => {
  let next
  let index = 0
  let token: number
  let state = TokenizerState.TopLevelContent
  const tokens: CssToken[] = []
  while (index < text.length) {
    const part = text.slice(index)
    switch (state) {
      case TokenizerState.AfterPropertyName:
        if ((next = RE_COLON.exec(part))) {
          token = TokenType.PropertyColon
          state = TokenizerState.AfterPropertyNameAfterColon
        } else if ((next = RE_NEW_LINE.exec(part))) {
          token = TokenType.NewLine
          state = TokenizerState.InsideSelector
        } else if ((next = RE_CURLY_CLOSE.exec(part))) {
          token = TokenType.CurlyClose
          state = TokenizerState.TopLevelContent
        } else if ((next = RE_WHITESPACE.exec(part))) {
          token = TokenType.Whitespace
          state = TokenizerState.AfterPropertyName
        } else {
          throw new Error('no')
        }
        break
      case TokenizerState.AfterPropertyNameAfterColon:
        if ((next = RE_PROPERTY_VALUE.exec(part))) {
          token = TokenType.PropertyValue
          state = TokenizerState.AfterPropertyValue
        } else if ((next = RE_NEW_LINE.exec(part))) {
          token = TokenType.NewLine
          state = TokenizerState.InsideSelector
        } else {
          throw new Error('no')
        }
        break
      case TokenizerState.AfterPropertyValue:
        if ((next = RE_SEMICOLON.exec(part))) {
          token = TokenType.PropertySemicolon
          state = TokenizerState.InsideSelector
        } else if ((next = RE_NEW_LINE.exec(part))) {
          token = TokenType.NewLine
          state = TokenizerState.InsideSelector
        } else {
          throw new Error('no')
        }
        break
      case TokenizerState.AfterSelector:
        if ((next = RE_WHITESPACE.exec(part))) {
          token = TokenType.Whitespace
          state = TokenizerState.AfterSelector
        } else if ((next = RE_CURLY_OPEN.exec(part))) {
          token = TokenType.CurlyOpen
          state = TokenizerState.InsideSelector
        } else if ((next = RE_SELECTOR.exec(part))) {
          token = TokenType.Selector
          state = TokenizerState.AfterSelector
        } else if ((next = RE_CURLY_CLOSE.exec(part))) {
          token = TokenType.Text
          state = TokenizerState.AfterSelector
        } else {
          throw new Error('no')
        }
        break
      case TokenizerState.InsideSelector:
        if ((next = RE_WHITESPACE.exec(part))) {
          token = TokenType.Whitespace
          state = TokenizerState.InsideSelector
        } else if ((next = RE_PROPERTY_NAME.exec(part))) {
          token = TokenType.PropertyName
          state = TokenizerState.AfterPropertyName
        } else if ((next = RE_CURLY_CLOSE.exec(part))) {
          token = TokenType.CurlyClose
          state = TokenizerState.TopLevelContent
        } else if ((next = RE_NEW_LINE.exec(part))) {
          token = TokenType.NewLine
        } else {
          throw new Error('no')
        }
        break
      case TokenizerState.TopLevelContent:
        if ((next = RE_IMPORT.exec(part))) {
          token = TokenType.Text
        } else if ((next = RE_SELECTOR.exec(part))) {
          token = TokenType.Selector
          state = TokenizerState.AfterSelector
        } else if ((next = RE_WHITESPACE.exec(part))) {
          token = TokenType.Whitespace
          state = TokenizerState.TopLevelContent
        } else if ((next = RE_NEW_LINE.exec(part))) {
          token = TokenType.NewLine
          state = TokenizerState.TopLevelContent
        } else {
          throw new Error('no')
        }
        break
      default:
        throw new Error('no')
    }

    index += next[0].length
    tokens.push({ offset: index, type: token })
  }
  return tokens
}
