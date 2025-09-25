# Bitcoin Script Bridge to Clarity

A tool that converts Bitcoin Script functionality into Clarity smart contracts, enabling Bitcoin Script logic to run on the Stacks blockchain.

## Technology Stack

- **Clarinet**: 3.x
- **Clarity**: Version 3
- **Node.js**: 18+ LTS

## Quick Start

```bash
# Install dependencies
npm install

# Check contracts
clarinet check

# Run tests
npm test
```

## Project Structure

```
contracts/
├── script-parser.clar    # Bitcoin Script opcode parser
tests/
├── script-parser.test.ts # Parser tests
```

## License

MIT
