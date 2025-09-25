import { Cl } from "@stacks/transactions";
import { beforeEach, describe, expect, it } from "vitest";

const accounts = simnet.getAccounts();
const deployer = accounts.get("deployer")!;
const alice = accounts.get("wallet_1")!;

const scriptParserContract = Cl.contractPrincipal(deployer, "script-parser");

describe("Bitcoin Script Parser", () => {
  beforeEach(() => {
    // Setup for each test - no special initialization needed for parser
  });

  it("ensures simnet is well initialised", () => {
    expect(simnet.blockHeight).toBeDefined();
  });

  it("validates individual opcodes correctly", () => {
    // Test valid opcode (OP_DUP = 118)
    const validResult = simnet.callReadOnlyFn(
      "script-parser",
      "is-valid-opcode",
      [Cl.uint(118)],
      alice
    );
    expect(validResult.result).toStrictEqual(Cl.bool(true));

    // Test invalid opcode
    const invalidResult = simnet.callReadOnlyFn(
      "script-parser", 
      "is-valid-opcode",
      [Cl.uint(255)],
      alice
    );
    expect(invalidResult.result).toStrictEqual(Cl.bool(false));
  });

  it("returns correct opcode names", () => {
    // Test OP_DUP
    const dupResult = simnet.callReadOnlyFn(
      "script-parser",
      "get-opcode-name", 
      [Cl.uint(118)],
      alice
    );
    expect(dupResult.result).toStrictEqual(Cl.stringAscii("OP_DUP"));

    // Test unknown opcode
    const unknownResult = simnet.callReadOnlyFn(
      "script-parser",
      "get-opcode-name",
      [Cl.uint(255)],
      alice  
    );
    expect(unknownResult.result).toStrictEqual(Cl.stringAscii("UNKNOWN"));
  });

  it("analyzes script complexity correctly", () => {
    // Test empty script
    const emptyResult = simnet.callReadOnlyFn(
      "script-parser",
      "analyze-script-complexity",
      [Cl.bufferFromHex("")],
      alice
    );
    expect(emptyResult.result).toBeOk(Cl.tuple({
      length: Cl.uint(0),
      "unique-opcodes": Cl.uint(0),
      "complexity-score": Cl.uint(0)
    }));

    // Test simple script (4 bytes)
    const simpleResult = simnet.callReadOnlyFn(
      "script-parser", 
      "analyze-script-complexity",
      [Cl.bufferFromHex("76a914")], // OP_DUP OP_HASH160 PUSH20
      alice
    );
    expect(simpleResult.result).toBeOk(Cl.tuple({
      length: Cl.uint(4),
      "unique-opcodes": Cl.uint(1),
      "complexity-score": Cl.uint(14)
    }));
  });

  it("identifies P2PKH script type correctly", () => {
    // Standard P2PKH script pattern (25 bytes)
    // OP_DUP OP_HASH160 <20 bytes hash> OP_EQUALVERIFY OP_CHECKSIG
    const p2pkhScript = "76a914" + "00".repeat(20) + "88ac";
    
    const result = simnet.callPublicFn(
      "script-parser",
      "get-script-type",
      [Cl.bufferFromHex(p2pkhScript)],
      alice
    );
    expect(result.result).toBeOk(Cl.uint(1)); // SCRIPT_TYPE_P2PKH
  });

  it("identifies P2SH script type correctly", () => {
    // Standard P2SH script pattern (23 bytes)  
    // OP_HASH160 <20 bytes hash> OP_EQUAL
    const p2shScript = "a914" + "00".repeat(20) + "87";
    
    const result = simnet.callPublicFn(
      "script-parser",
      "get-script-type", 
      [Cl.bufferFromHex(p2shScript)],
      alice
    );
    expect(result.result).toBeOk(Cl.uint(2)); // SCRIPT_TYPE_P2SH
  });

  it("identifies unknown script types", () => {
    const unknownScript = "12345678";
    
    const result = simnet.callPublicFn(
      "script-parser",
      "get-script-type",
      [Cl.bufferFromHex(unknownScript)], 
      alice
    );
    expect(result.result).toBeOk(Cl.uint(0)); // SCRIPT_TYPE_UNKNOWN
  });

  it("validates script parsing with all components", () => {
    const testScript = "76a914" + "00".repeat(20) + "88ac";
    
    const result = simnet.callPublicFn(
      "script-parser",
      "parse-script",
      [Cl.bufferFromHex(testScript)],
      alice
    );
    
    expect(result.result).toBeOk(Cl.tuple({
      script: Cl.bufferFromHex(testScript),
      length: Cl.uint(25),
      type: Cl.uint(1), // P2PKH
      complexity: Cl.tuple({
        length: Cl.uint(25),
        "unique-opcodes": Cl.uint(3),
        "complexity-score": Cl.uint(55)
      })
    }));
  });

  it("rejects scripts that are too long", () => {
    // Create a script longer than max length (1000 bytes)
    const longScript = "00".repeat(1001);
    
    const result = simnet.callPublicFn(
      "script-parser", 
      "parse-script",
      [Cl.bufferFromHex(longScript)],
      alice
    );
    expect(result.result).toBeErr(Cl.uint(1002)); // ERR_SCRIPT_TOO_LONG
  });

  it("validates opcodes in a script", () => {
    const validScript = "76a914"; // OP_DUP OP_HASH160 OP_PUSH_20
    
    const result = simnet.callPublicFn(
      "script-parser",
      "validate-opcodes", 
      [Cl.bufferFromHex(validScript)],
      alice
    );
    expect(result.result).toBeOk(Cl.bool(true));
  });

  it("handles edge cases gracefully", () => {
    // Test with single byte
    const singleByte = simnet.callPublicFn(
      "script-parser",
      "parse-script",
      [Cl.bufferFromHex("76")], // Just OP_DUP
      alice
    );
    expect(singleByte.result).toBeOk(Cl.tuple({
      script: Cl.bufferFromHex("76"),
      length: Cl.uint(1),
      type: Cl.uint(0), // UNKNOWN (not a standard pattern)
      complexity: Cl.tuple({
        length: Cl.uint(1),
        "unique-opcodes": Cl.uint(1),
        "complexity-score": Cl.uint(11)
      })
    }));
  });
});