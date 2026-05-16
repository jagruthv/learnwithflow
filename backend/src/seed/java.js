const seedJava = async (client) => {
  console.log('  ▶ Seeding Java Complete Curriculum...');

  // 1. Get Subject ID
  const { rows: [subject] } = await client.query(`SELECT id FROM subjects WHERE slug='java'`);
  const sid = subject.id;

  // 2. Volumes
  const vols = await Promise.all([
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,1) RETURNING id`, [sid, 'Module 1: Java Fundamentals & Tricky Mechanics']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,2) RETURNING id`, [sid, 'Module 2: Arrays & String Manipulation']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,3) RETURNING id`, [sid, 'Module 3: The Collections Framework']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,4) RETURNING id`, [sid, 'Module 4: Exception Handling']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,5) RETURNING id`, [sid, 'Module 5: Java 8+ Features']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,6) RETURNING id`, [sid, 'Module 6: Advanced Internals']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,7) RETURNING id`, [sid, 'Module 7: Advanced Concurrency']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,8) RETURNING id`, [sid, 'Module 8: JVM Internals & Memory Architecture']),
    client.query(`INSERT INTO volumes(subject_id, title, sort_order) VALUES($1,$2,9) RETURNING id`, [sid, 'Module 9: High-Yield Design Patterns'])
  ]);
  
  const v1 = vols[0].rows[0].id; // Module 1

  // 3. Chapters for Module 1
  const chaps = await Promise.all([
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,1) RETURNING id`, [v1, sid, 'Data Types & Memory']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,2) RETURNING id`, [v1, sid, 'Operators & Bit Manipulation']),
    client.query(`INSERT INTO chapters(volume_id, subject_id, title, sort_order) VALUES($1,$2,$3,3) RETURNING id`, [v1, sid, 'Control Flow Edge Cases'])
  ]);
  
  const c_datatypes = chaps[0].rows[0].id;
  const c_operators = chaps[1].rows[0].id;
  const c_controlflow = chaps[2].rows[0].id;

  // 4. Concepts for Module 1
  const concepts = [
    // --- Data Types & Memory ---
    {
      ch: c_datatypes, title: 'Primitive Data Types & Exact Memory Sizes', code_language: 'java', sort_order: 1,
      content: `### The Working Rule\nJava is statically typed. Every variable must be declared with a data type. Unlike C/C++, the size of primitives in Java is strictly defined and platform-independent (JVM guarantees this).\n\n- \`byte\` (1 byte): -128 to 127\n- \`short\` (2 bytes): -32,768 to 32,767\n- \`int\` (4 bytes): -2^31 to 2^31-1\n- \`long\` (8 bytes): -2^63 to 2^63-1\n- \`float\` (4 bytes): Single-precision 32-bit IEEE 754\n- \`double\` (8 bytes): Double-precision 64-bit IEEE 754\n- \`char\` (2 bytes): Unicode character, 0 to 65,535\n- \`boolean\` (1 bit theoretically, but size is JVM dependent)\n\n> [!NOTE]\n> **Tricky Detail:** A \`char\` in Java is 2 bytes (16 bits) because it uses UTF-16 encoding, unlike C/C++ where \`char\` is 1 byte (ASCII).`,
      code_example: `public class MemoryDemo {\n    public static void main(String[] args) {\n        byte b = 127;\n        // byte overflow = 128; // Compile-time error: Type mismatch\n        \n        long maxLong = 9223372036854775807L; // Note the 'L'\n        float f = 3.14f; // Note the 'f'. Without it, 3.14 is a double!\n        \n        char c = '\\u0041'; // Unicode for 'A'\n        System.out.println(c);\n    }\n}`
    },
    {
      ch: c_datatypes, title: 'Wrapper Classes and Auto-boxing/Unboxing', code_language: 'java', sort_order: 2,
      content: `### The Working Rule\nPrimitives are fast and live on the Stack. But Java's Collection Framework (like \`ArrayList\`) only stores Objects (living on the Heap). Wrapper classes (\`Integer\`, \`Double\`, \`Character\`, etc.) wrap primitives into Objects.\n\n- **Autoboxing:** Automatic conversion from primitive to wrapper (e.g., \`int\` -> \`Integer\`).\n- **Unboxing:** Automatic conversion from wrapper to primitive.\n\n> [!WARNING]\n> **Performance Hit:** Frequent autoboxing/unboxing inside large loops creates thousands of temporary objects on the Heap, triggering the Garbage Collector.`,
      code_example: `import java.util.ArrayList;\n\npublic class BoxingDemo {\n    public static void main(String[] args) {\n        ArrayList<Integer> list = new ArrayList<>();\n        \n        // Autoboxing: primitive 10 is converted to new Integer(10)\n        list.add(10);\n        \n        // Unboxing: Integer object is converted back to int\n        int num = list.get(0);\n    }\n}`
    },
    {
      ch: c_datatypes, title: 'Integer Caching (The -128 to 127 Pool Trap)', code_language: 'java', sort_order: 3,
      content: `### The Working Rule\nTo save memory, Java caches \`Integer\` objects for values between **-128 and 127**. If you create two \`Integer\` objects with the same value in this range using autoboxing or \`Integer.valueOf()\`, they point to the *exact same object in memory*.\n\nValues outside this range create a new object on the Heap every time.\n\n> [!CAUTION]\n> **The MCQ Trap:** Always use \`.equals()\` to compare object values, never \`==\`. \`==\` compares memory references. Interviewers love this trap.`,
      code_example: `public class IntegerCacheDemo {\n    public static void main(String[] args) {\n        // Inside the cache pool (-128 to 127)\n        Integer a = 100;\n        Integer b = 100;\n        System.out.println(a == b); // TRUE (Same memory reference)\n\n        // Outside the cache pool\n        Integer x = 200;\n        Integer y = 200;\n        System.out.println(x == y); // FALSE (Different objects on heap)\n        System.out.println(x.equals(y)); // TRUE (Values are equal)\n    }\n}`
    },

    // --- Operators & Bit Manipulation ---
    {
      ch: c_operators, title: 'Bitwise Operators (&, |, ^, ~)', code_language: 'java', sort_order: 1,
      content: `### The Working Rule\nBitwise operators operate directly on the binary representation of integers. They are blazingly fast and crucial for optimal DSA solutions.\n\n- **AND (\`&\`)**: Returns 1 if both bits are 1.\n- **OR (\`|\`)**: Returns 1 if either bit is 1.\n- **XOR (\`^\`)**: Returns 1 if bits are different. (Magic property: \`A ^ A = 0\`, \`A ^ 0 = A\`).\n- **NOT (\`~\`)**: Inverts all bits (1's complement).\n\n> [!TIP]\n> **Quick Hacks:**\n> - Check if Even/Odd: \`(n & 1) == 0\` is Even, \`1\` is Odd.\n> - Find single missing element in pairs: XOR all elements. The paired ones cancel to 0, leaving the single element.`,
      code_example: `public class BitwiseDemo {\n    public static void main(String[] args) {\n        int a = 5; // Binary: 0101\n        int b = 3; // Binary: 0011\n\n        System.out.println(a & b); // 0001 = 1\n        System.out.println(a | b); // 0111 = 7\n        System.out.println(a ^ b); // 0110 = 6\n        \n        // XOR trick to swap variables without a temp variable\n        int x = 10, y = 20;\n        x = x ^ y;\n        y = x ^ y; // y becomes 10\n        x = x ^ y; // x becomes 20\n    }\n}`
    },
    {
      ch: c_operators, title: 'Shift Operators (<<, >>, >>>)', code_language: 'java', sort_order: 2,
      content: `### The Working Rule\nShift operators move the bits of a number left or right.\n\n- **Left Shift (\`<<\`)**: Shifts bits left, fills with 0. Equivalent to multiplying by 2^k.\n- **Signed Right Shift (\`>>\`)**: Shifts bits right, preserves the sign bit (1 for negative, 0 for positive). Equivalent to dividing by 2^k.\n- **Unsigned Right Shift (\`>>>\`)**: Shifts bits right, ALWAYS fills with 0, regardless of the sign.\n\n> [!IMPORTANT]\n> C/C++ does NOT have the \`>>>\` operator. In Java, \`>>>\` is specifically used when you are dealing with binary data (like colors, cryptography, hashes) where the sign bit doesn't represent "negative", but is just another bit of data.`,
      code_example: `public class ShiftDemo {\n    public static void main(String[] args) {\n        int n = 8;  // Binary: 0000...1000\n        \n        // Multiply by 2\n        System.out.println(n << 1); // 16 (0000...10000)\n        \n        // Divide by 2\n        System.out.println(n >> 1); // 4 (0000...0100)\n        \n        int neg = -8; // Binary: 1111...1000\n        System.out.println(neg >> 1);  // -4 (1111...1100) -> Sign preserved\n        System.out.println(neg >>> 1); // 2147483644 (0111...1100) -> Filled with 0\n    }\n}`
    },

    // --- Control Flow Edge Cases ---
    {
      ch: c_controlflow, title: 'Labeled Break and Continue', code_language: 'java', sort_order: 1,
      content: `### The Working Rule\nA standard \`break\` or \`continue\` only affects the innermost loop it resides in. If you are deeply nested inside a matrix/2D array and need to break out of *all* loops, you use a **Label**.\n\nA label is just an identifier followed by a colon (e.g., \`outerLoop:\`) placed right before the loop.\n\n> [!NOTE]\n> Labels are the closest thing Java has to a \`goto\` statement (which is a reserved keyword in Java but not implemented).`,
      code_example: `public class LabelDemo {\n    public static void main(String[] args) {\n        int[][] matrix = { {1, 2}, {3, 4}, {5, 6} };\n        int target = 4;\n        boolean found = false;\n\n        searchLabel: // Label for the outer loop\n        for (int i = 0; i < matrix.length; i++) {\n            for (int j = 0; j < matrix[i].length; j++) {\n                if (matrix[i][j] == target) {\n                    found = true;\n                    break searchLabel; // Breaks both loops!\n                }\n            }\n        }\n        System.out.println("Found: " + found);\n    }\n}`
    },
    {
      ch: c_controlflow, title: 'Modern Switch Expressions (Java 14+)', code_language: 'java', sort_order: 2,
      content: `### The Working Rule\nJava 14 introduced **Switch Expressions**, which solve the verbosity and "fall-through" bugs of traditional switch statements.\n\nInstead of \`case X:\` and \`break;\`, you use the arrow syntax \`case X ->\`. It also allows the switch block to **return a value** directly (acting as an expression).\n\nIf a case block has multiple lines and needs to return a value, you use the new \`yield\` keyword instead of \`return\`.\n\n> [!TIP]\n> Switch expressions are exhaustive. If you are switching over an Enum, the compiler will enforce that you handle all possible enum values!`,
      code_example: `public class SwitchDemo {\n    public static void main(String[] args) {\n        String day = "TUESDAY";\n\n        // Traditional switch requires break to prevent fall-through\n        // Modern switch as an expression returning a value\n        int numLetters = switch (day) {\n            case "MONDAY", "FRIDAY", "SUNDAY" -> 6;\n            case "TUESDAY" -> { \n                System.out.println("It's Tuesday!"); \n                yield 7; // Use yield to return value from block\n            }\n            case "THURSDAY", "SATURDAY" -> 8;\n            case "WEDNESDAY" -> 9;\n            default -> 0;\n        };\n        \n        System.out.println("Letters: " + numLetters);\n    }\n}`
    }
  ];

  for (const c of concepts) {
    await client.query(`INSERT INTO concepts(chapter_id, title, content, code_example, code_language, sort_order) VALUES($1,$2,$3,$4,$5,$6)`, 
    [c.ch, c.title, c.content, c.code_example, c.code_language, c.sort_order]);
  }

  const qs = [
    // --- Level 1 (TCS/Mass Recruiter) ---
    {
      ch: c_datatypes, type: 'code_output', diff: 'easy',
      q: 'What is the output of the following Java snippet?',
      code_snippet: `Integer a = 127;\nInteger b = 127;\nInteger c = 128;\nInteger d = 128;\nSystem.out.println((a == b) + " " + (c == d));`,
      code_language: 'java',
      options: [{id:'a',text:'true true'}, {id:'b',text:'false false'}, {id:'c',text:'true false'}, {id:'d',text:'false true'}],
      ans: ['c'],
      exp: 'Integer caching in Java caches values between -128 and 127. So, `a` and `b` point to the same cached object. However, `c` and `d` (128) are outside the cache, so new objects are created on the Heap.\n\n> **Interview Speed-Solve:** If the number is between -128 and 127, `==` is true. Otherwise, `==` is false.',
      company_tags: ['tcs', 'wipro', 'cognizant']
    },
    {
      ch: c_operators, type: 'code_output', diff: 'easy',
      q: 'Which of the following is the fastest way to multiply an integer `n` by 8 in Java?',
      code_snippet: null,
      code_language: 'java',
      options: [{id:'a',text:'n * 8'}, {id:'b',text:'n << 3'}, {id:'c',text:'n >> 3'}, {id:'d',text:'n ^ 8'}],
      ans: ['b'],
      exp: 'The left shift operator `<<` shifts bits to the left, effectively multiplying the number by 2 for each shift. Shifting by 3 (`n << 3`) multiplies by 2^3 = 8. Bitwise operations are executed directly at the CPU level, making them faster than arithmetic multiplication.\n\n> **Interview Speed-Solve:** Left shift `<< k` means multiply by 2^k. Right shift `>> k` means divide by 2^k.',
      company_tags: ['infosys', 'tcs']
    },
    {
      ch: c_datatypes, type: 'mcq_single', diff: 'easy',
      q: 'What is the size of the `char` data type in Java?',
      code_snippet: null,
      code_language: 'java',
      options: [{id:'a',text:'1 byte'}, {id:'b',text:'2 bytes'}, {id:'c',text:'4 bytes'}, {id:'d',text:'Depends on the OS'}],
      ans: ['b'],
      exp: 'Unlike C/C++ where char is 1 byte (ASCII), Java uses Unicode (specifically UTF-16) to represent characters, which requires 2 bytes of memory to store characters from international languages.\n\n> **Interview Speed-Solve:** Java uses Unicode, so char is always 2 bytes (16 bits).',
      company_tags: ['wipro', 'accenture']
    },
    {
      ch: c_controlflow, type: 'code_output', diff: 'easy',
      q: 'What is the output of the following Java code?',
      code_snippet: `int count = 0;\nouter:\nfor (int i = 0; i < 3; i++) {\n    for (int j = 0; j < 3; j++) {\n        if (i == 1) continue outer;\n        count++;\n    }\n}\nSystem.out.println(count);`,
      code_language: 'java',
      options: [{id:'a',text:'9'}, {id:'b',text:'6'}, {id:'c',text:'3'}, {id:'d',text:'0'}],
      ans: ['b'],
      exp: 'The outer loop runs for i=0, i=1, i=2. When i=0, the inner loop runs 3 times (count=3). When i=1, `continue outer` skips the rest of the inner loop immediately and goes to i=2. When i=2, inner loop runs 3 times (count becomes 6).\n\n> **Interview Speed-Solve:** Trace the loop: i=0 adds 3. i=1 skips inner. i=2 adds 3. Total = 6.',
      company_tags: ['tcs', 'cognizant']
    },
    {
      ch: c_operators, type: 'coding', diff: 'easy',
      q: 'Given an integer `n`, return `true` if it is an even number, but you MUST use a bitwise operator (do not use the modulo `%` operator).',
      code_language: 'java',
      starter_code: JSON.stringify({ java: `class Solution {\n    public boolean isEven(int n) {\n        // Write your code here\n        return false;\n    }\n}` }),
      driver_code: JSON.stringify({
        java: `import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if(!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        Solution sol = new Solution();\n        System.out.print(sol.isEven(n) ? "true" : "false");\n    }\n}`
      }),
      test_cases: JSON.stringify([
        { input: '4', expected_output: 'true', hidden: false },
        { input: '7', expected_output: 'false', hidden: false },
        { input: '0', expected_output: 'true', hidden: true },
        { input: '-2', expected_output: 'true', hidden: true }
      ]),
      ans: [],
      exp: 'In binary, the rightmost bit of any even number is 0, and for any odd number it is 1. If we bitwise AND the number with 1 (`n & 1`), it isolates the rightmost bit. If the result is 0, the number is even.\n\n> **Interview Speed-Solve:** `(n & 1) == 0` checks for even numbers instantly using bitwise AND.',
      approach: `**Approach:**\n1. In the binary numeral system, all powers of 2 are even except 2^0 which is 1.\n2. This means the parity (even/odd) of a number is completely determined by its least significant bit (the rightmost bit).\n3. By doing \`n & 1\`, we isolate this last bit. If it's 0, the number is even. If 1, it's odd.`,
      optimal_solution: JSON.stringify({
        java: `class Solution {\n    public boolean isEven(int n) {\n        return (n & 1) == 0;\n    }\n}`
      }),
      company_tags: ['tcs', 'wipro']
    },
    // --- Level 2 (Product Based - 8-15 LPA) ---
    {
      ch: c_operators, type: 'coding', diff: 'medium',
      q: 'Given an integer `n`, find the number of set bits (1s) in its binary representation. You must use the Brian Kernighan algorithm.',
      code_language: 'java',
      starter_code: JSON.stringify({ java: `class Solution {\n    public int countSetBits(int n) {\n        // Write your code here\n        return 0;\n    }\n}` }),
      driver_code: JSON.stringify({
        java: `import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if(!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        Solution sol = new Solution();\n        System.out.print(sol.countSetBits(n));\n    }\n}`
      }),
      test_cases: JSON.stringify([
        { input: '9', expected_output: '2', hidden: false },
        { input: '15', expected_output: '4', hidden: false },
        { input: '128', expected_output: '1', hidden: true },
        { input: '0', expected_output: '0', hidden: true }
      ]),
      ans: [],
      exp: 'Brian Kernighan’s algorithm subtracts 1 from a number and does a bitwise AND with itself (`n = n & (n - 1)`). This perfectly unsets the rightmost set bit in one operation. You just count how many times you can do this until the number becomes 0.\n\n> **Interview Speed-Solve:** `n & (n - 1)` turns off the rightmost 1-bit. Loop and count until `n == 0`.',
      approach: `**Approach:**\n1. While \`n\` is greater than 0, increment a \`count\`.\n2. Apply the operation \`n = n & (n - 1)\`.\n3. This operation flips the least significant 1-bit to 0.\n4. It runs exactly the number of times there are set bits, which is much faster than checking all 32 bits (O(k) where k is the number of set bits).`,
      optimal_solution: JSON.stringify({
        java: `class Solution {\n    public int countSetBits(int n) {\n        int count = 0;\n        while (n > 0) {\n            n = n & (n - 1);\n            count++;\n        }\n        return count;\n    }\n}`
      }),
      company_tags: ['amazon', 'microsoft', 'oracle']
    },
    {
      ch: c_datatypes, type: 'mcq_single', diff: 'medium',
      q: 'Why should you use `BigDecimal` instead of `double` when dealing with currency/money in Java?',
      code_language: 'java',
      options: [{id:'a',text:'BigDecimal is faster than double'}, {id:'b',text:'Double causes precision loss due to IEEE 754 floating-point math'}, {id:'c',text:'Double has a smaller maximum value'}, {id:'d',text:'BigDecimal is thread-safe while double is not'}],
      ans: ['b'],
      exp: 'Floating-point numbers (float and double) cannot accurately represent base-10 fractions (like 0.1) in binary. For example, `0.1 + 0.2` in `double` yields `0.30000000000000004`. `BigDecimal` handles exact arbitrary-precision decimal numbers, which is mandatory for financial calculations.\n\n> **Interview Speed-Solve:** Never use `float` or `double` for money. Always use `BigDecimal` to prevent IEEE 754 rounding errors.',
      company_tags: ['jpmorgan', 'goldman sachs', 'morgan stanley']
    },
    {
      ch: c_controlflow, type: 'code_output', diff: 'medium',
      q: 'Consider the new Switch Expressions in Java. Which of the following statements is FALSE?',
      code_language: 'java',
      options: [{id:'a',text:'Switch expressions evaluate to a single value and can be assigned to a variable.'}, {id:'b',text:'You must use the `yield` keyword to return a value from a multi-line switch block.'}, {id:'c',text:'Switch expressions require a `break` statement to prevent fall-through.'}, {id:'d',text:'Switch expressions are exhaustive, meaning all possible cases must be covered or a default is required.'}],
      ans: ['c'],
      exp: 'Modern switch expressions (using the `->` syntax) do NOT suffer from fall-through. Only the matched block is executed, so `break` statements are unnecessary and not allowed in the arrow syntax.\n\n> **Interview Speed-Solve:** Modern switch (`case ->`) has NO fall-through. You do not need `break`.',
      company_tags: ['oracle', 'ibm']
    },
    
    // --- Level 3 (High-LPA/FAANG - 20+ LPA) ---
    {
      ch: c_operators, type: 'coding', diff: 'hard',
      q: 'You are given an array of integers where every element appears exactly THREE times, except for one element which appears exactly ONCE. Find that single one. You must solve it in O(N) time and O(1) space using Bit Manipulation.',
      code_language: 'java',
      starter_code: JSON.stringify({ java: `class Solution {\n    public int singleNumber(int[] nums) {\n        // Write your code here\n        return 0;\n    }\n}` }),
      driver_code: JSON.stringify({
        java: `import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if(!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int[] arr = new int[n];\n        for(int i=0; i<n; i++) arr[i] = sc.nextInt();\n        Solution sol = new Solution();\n        System.out.print(sol.singleNumber(arr));\n    }\n}`
      }),
      test_cases: JSON.stringify([
        { input: '4\n2 2 3 2', expected_output: '3', hidden: false },
        { input: '7\n0 1 0 1 0 1 99', expected_output: '99', hidden: false },
        { input: '1\n-5', expected_output: '-5', hidden: true }
      ]),
      ans: [],
      exp: 'This is a classic bit manipulation hard problem. If you count the number of 1s at each bit position for all numbers, any bit position whose sum is NOT a multiple of 3 must belong to the single number.\n\n> **Interview Speed-Solve:** Count set bits at each 32 positions. If `count % 3 != 0`, that bit is set in the isolated number.',
      approach: `**Approach:**\n1. We cannot use simple XOR because the duplicates appear 3 times, not 2.\n2. Iterate through all 32 bit positions.\n3. For each bit position, count how many numbers in the array have a 1 at that position.\n4. Because all other numbers appear 3 times, the sum of 1s at any position will be a multiple of 3, UNLESS the single number also has a 1 there.\n5. If \`sum % 3 != 0\`, set that bit in the result variable using the bitwise OR operator.`,
      optimal_solution: JSON.stringify({
        java: `class Solution {\n    public int singleNumber(int[] nums) {\n        int ans = 0;\n        for (int i = 0; i < 32; i++) {\n            int sum = 0;\n            for (int num : nums) {\n                if (((num >> i) & 1) == 1) {\n                    sum++;\n                }\n            }\n            if (sum % 3 != 0) {\n                ans |= (1 << i);\n            }\n        }\n        return ans;\n    }\n}`
      }),
      company_tags: ['google', 'amazon', 'microsoft']
    },
    {
      ch: c_datatypes, type: 'code_output', diff: 'hard',
      q: 'Consider standard IEEE 754 floating point arithmetic in Java. What does this snippet print?',
      code_snippet: `double d1 = 0.0 / 0.0;\ndouble d2 = 0.0 / 0.0;\nSystem.out.println(d1 == d2);`,
      code_language: 'java',
      options: [{id:'a',text:'true'}, {id:'b',text:'false'}, {id:'c',text:'ArithmeticException'}, {id:'d',text:'Compilation Error'}],
      ans: ['b'],
      exp: 'Dividing 0.0 by 0.0 in floating-point math does not throw an exception; it evaluates to `NaN` (Not a Number). By IEEE 754 definition, `NaN` is not equal to anything, not even itself. Therefore, `NaN == NaN` evaluates to `false`.\n\n> **Interview Speed-Solve:** `NaN` is never equal to `NaN`. `0.0/0.0 == 0.0/0.0` is ALWAYS false.',
      company_tags: ['apple', 'bloomberg']
    }
  ];

  for (const q of qs) {
    await client.query(
      `INSERT INTO questions(chapter_id, subject_id, type, difficulty, question_text, code_snippet, code_language, options, correct_answers, explanation, company_tags, starter_code, test_cases, driver_code, approach, optimal_solution) 
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
      [q.ch, sid, q.type, q.diff, q.q, q.code_snippet, q.code_language, 
       q.options?JSON.stringify(q.options):null, q.ans, q.exp, q.company_tags,
       q.starter_code, q.test_cases, q.driver_code, q.approach, q.optimal_solution]
    );
  }

  console.log('     Module 1 Questions Seeded.');
};

module.exports = seedJava;
