import createAvaRule, {visitIf} from '../create-ava-rule.js';
import util from '../util.js';

const MESSAGE_ID = 'no-inline-assertions';

const promiseMethods = new Set(['notThrowsAsync', 'throwsAsync', 'try']);

/** Check whether a call is an assertion which does not return a promise. */
const isSynchronousAssertion = ({callee}) => {
	if (
		callee.type !== 'MemberExpression'
		|| !util.isTestObject(util.getNameOfRootNodeObject(callee))
		|| util.isPropertyUnderContext(callee)
	) {
		return false;
	}

	const {name} = util.getRootNode(callee).property;
	return Boolean(name) && !promiseMethods.has(name);
};

const create = context => {
	const ava = createAvaRule(context.sourceCode);
	const {sourceCode} = context;

	return ava.merge({
		CallExpression: visitIf([
			ava.isInTestFile,
			ava.isTestNode,
		])(node => {
			const functionArgument = util.getExecutableTestImplementation(node, sourceCode);
			if (!util.isFunctionExpression(functionArgument)) {
				return;
			}

			const {body} = functionArgument;
			if (body.type === 'CallExpression') {
				context.report({
					node,
					messageId: MESSAGE_ID,
					fix(fixer) {
						// The body can be in parentheses, which are not part of the node.
						const arrow = sourceCode.getTokenBefore(body, token => token.value === '=>');
						const bodyStart = sourceCode.getTokenAfter(arrow);

						return [
							// AVA waits for a returned promise.
							fixer.insertTextBefore(bodyStart, isSynchronousAssertion(body) ? '{' : '{return '),
							fixer.insertTextAfter(functionArgument, '}'),
						];
					},
				});
			}
		}),
	});
};

export default {
	create,
	meta: {
		type: 'suggestion',
		docs: {
			description: 'Disallow inline assertions.',
			recommended: true,
			url: util.getDocsUrl(import.meta.filename),
		},
		fixable: 'code',
		schema: [],
		messages: {
			[MESSAGE_ID]: 'The test implementation should not be an inline arrow function.',
		},
		languages: ['js/js'],
	},
};
