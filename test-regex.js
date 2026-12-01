// Test template literal escapes
console.log('Template \\b:', '\b');  // backspace
console.log('Template \\\\b:', '\\b');  // backslash + b
console.log('Template \\\\\\\\b:', '\\\\b');  // two backslashes + b

// In template literals
console.log('TL \\b:', `\b`);
console.log('TL \\\\b:', `\\b`);
console.log('TL \\\\\\\\b:', `\\\\b`);

// RegExp from template
console.log('RegExp from TL \\b:', new RegExp(`\b`));
console.log('RegExp from TL \\\\b:', new RegExp(`\\b`));
console.log('RegExp from TL \\\\\\\\b:', new RegExp(`\\\\b`));

// Test matching
console.log('Test \\b:', new RegExp(`\b`).test('black'));
console.log('Test \\\\b:', new RegExp(`\\b`).test('black'));
console.log('Test \\\\\\\\b:', new RegExp(`\\\\b`).test('black'));