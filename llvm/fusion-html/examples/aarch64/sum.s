	.text
	.file	"sum.c"
	.globl	sumPositive                     // -- Begin function sumPositive
	.p2align	2
	.type	sumPositive,@function
sumPositive:                            // @sumPositive
// %bb.0:
	cmp	w1, #1
	b.lt	.LBB0_4
// %bb.1:
	mov	x8, x0
	mov	w0, wzr
	mov	w9, w1
.LBB0_2:                                // =>This Inner Loop Header: Depth=1
	ldr	w10, [x8], #4
	subs	x9, x9, #1
	bic	w10, w10, w10, asr #31
	add	w0, w10, w0
	b.ne	.LBB0_2
// %bb.3:
	ret
.LBB0_4:
	mov	w0, wzr
	ret
.Lfunc_end0:
	.size	sumPositive, .Lfunc_end0-sumPositive
                                        // -- End function
	.ident	"clang version 18.1.8"
	.section	".note.GNU-stack","",@progbits
