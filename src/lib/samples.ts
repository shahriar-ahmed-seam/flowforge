// ─── Sample Programs ─────────────────────────────────────────────────────────
// Bite-sized, control-flow-rich programs that show off the parser.

export interface Sample {
  name: string;
  blurb: string;
  code: string;
}

export const SAMPLES: Sample[] = [
  {
    name: 'Fibonacci',
    blurb: 'Loops + branching',
    code: `function fibonacci(n) {
  if (n <= 1) {
    return n;
  }
  let a = 0;
  let b = 1;
  for (let i = 2; i <= n; i++) {
    let temp = a + b;
    a = b;
    b = temp;
  }
  return b;
}

let result = fibonacci(10);
console.log("Fibonacci(10) =", result);

if (result > 50) {
  console.log("That's a big number!");
} else {
  console.log("That's a small number.");
}
`,
  },
  {
    name: 'FizzBuzz',
    blurb: 'Nested conditionals in a loop',
    code: `for (let i = 1; i <= 15; i++) {
  if (i % 15 === 0) {
    console.log("FizzBuzz");
  } else if (i % 3 === 0) {
    console.log("Fizz");
  } else if (i % 5 === 0) {
    console.log("Buzz");
  } else {
    console.log(i);
  }
}
`,
  },
  {
    name: 'Binary search',
    blurb: 'While loop + early return',
    code: `function binarySearch(arr, target) {
  let low = 0;
  let high = arr.length - 1;
  while (low <= high) {
    let mid = Math.floor((low + high) / 2);
    if (arr[mid] === target) {
      return mid;
    }
    if (arr[mid] < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return -1;
}

let index = binarySearch([1, 3, 5, 7, 9], 7);
console.log("Found at", index);
`,
  },
  {
    name: 'Retry with backoff',
    blurb: 'Try / catch + loop',
    code: `function fetchWithRetry(attempts) {
  let delay = 100;
  for (let i = 0; i < attempts; i++) {
    try {
      let data = load();
      return data;
    } catch (err) {
      console.log("Attempt failed", i);
      delay = delay * 2;
    }
  }
  throw new Error("All attempts failed");
}
`,
  },
  {
    name: 'Grade classifier',
    blurb: 'Switch statement',
    code: `function classify(score) {
  let bucket = Math.floor(score / 10);
  switch (bucket) {
    case 10:
    case 9:
      return "A";
    case 8:
      return "B";
    case 7:
      return "C";
    default:
      return "F";
  }
}

console.log(classify(95));
`,
  },
];
