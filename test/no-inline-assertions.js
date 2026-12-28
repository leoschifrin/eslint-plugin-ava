import RuleTester from './helpers/rule-tester.js';
import rule from '../rules/no-inline-assertions.js';

const ruleTester = new RuleTester();

const errors = [{messageId: 'no-inline-assertions'}];

ruleTester.run('no-inline-assertions', rule, {
	valid: [
		// Shouldn't be triggered as the test implementation is not an inline arrow function
		'test("my test name", t => {\n t.true(fn()); \n});',
		'test("my test name", function (t) { foo(); });',
		// Shouldn't be triggered since test body is empty
		'test("my test name", () => {});',
		'test("my test name", t => {});',
		// Shouldn't be triggered since test body is ill-defined
		'test("my test name", t => "foo");',
		// Shouldn't be triggered since it's not a test file
		{code: 'test.todo("my test name");', noHeader: true},
		// Shouldn't be triggered since the signature is incorrect
		'test.todo("my test name", "bar");',
		'test.todo("my test name", undefined, t => {})',
		'import macro from "./macro.js"; test(macro, callback => callback());',
	],
	invalid: [
		{
			code: 'test("my test name", t => t.skip());',
			errors,
			output: 'test("my test name", t => {t.skip()});',
		},
		{
			code: 'test("my test name", t => t.true(fn()));',
			errors,
			output: 'test("my test name", t => {t.true(fn())});',
		},
		{
			code: 'test("my test name", t => \n t.true(fn()));',
			errors,
			output: 'test("my test name", t => \n {t.true(fn())});',
		},
		{
			code: 'test({exec: t => t.true(fn())});',
			errors,
			output: 'test({exec: t => {t.true(fn())}});',
		},
		{
			code: 'test("my test name", {exec: t => t.true(fn())});',
			errors,
			output: 'test("my test name", {exec: t => {t.true(fn())}});',
		},
		{
			code: 'const title = getTitle(); test(title, {exec: t => t.true(fn())});',
			errors,
			output: 'const title = getTitle(); test(title, {exec: t => {t.true(fn())}});',
		},
		{
			// Keep returning promises
			code: 'test("my test name", t => t.throwsAsync(fn));',
			errors,
			output: 'test("my test name", t => {return t.throwsAsync(fn)});',
		},
		{
			code: 'test("my test name", async t => t.notThrowsAsync.skip(fn));',
			errors,
			output: 'test("my test name", async t => {return t.notThrowsAsync.skip(fn)});',
		},
		{
			code: 'test("my test name", t => t.try(fn).then(attempt => attempt.commit()));',
			errors,
			output: 'test("my test name", t => {return t.try(fn).then(attempt => attempt.commit())});',
		},
		{
			code: 'test("my test name", t => helper(t));',
			errors,
			output: 'test("my test name", t => {return helper(t)});',
		},
		{
			code: 'test("my test name", t => t.context.helper(t));',
			errors,
			output: 'test("my test name", t => {return t.context.helper(t)});',
		},
		{
			code: 'test("my test name", t => t.is.skip(fn(), 1));',
			errors,
			output: 'test("my test name", t => {t.is.skip(fn(), 1)});',
		},
		{
			// Keep parentheses inside the braces
			code: 'test("my test name", t => (t.true(fn())));',
			errors,
			output: 'test("my test name", t => {(t.true(fn()))});',
		},
		{
			code: 'test("my test name", t => (\n helper(t)\n));',
			errors,
			output: 'test("my test name", t => {return (\n helper(t)\n)});',
		},
	],
});
