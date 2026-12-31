	.text
	.file	"visit.c"
	.globl	deposit                         // -- Begin function deposit
	.p2align	2
	.type	deposit,@function
deposit:                                // @deposit
// %bb.0:                               // %entry
	mov	x8, x0
	ldr	w9, [x8, #4]
	add	w9, w9, #1
	str	w9, [x8, #4]
	ldr	w9, [x8]
	add	w0, w9, w1
	str	w0, [x8]
	ret
.Lfunc_end0:
	.size	deposit, .Lfunc_end0-deposit
                                        // -- End function
	.globl	visit                           // -- Begin function visit
	.p2align	2
	.type	visit,@function
visit:                                  // @visit
// %bb.0:                               // %entry
	sub	sp, sp, #80
	stp	x29, x30, [sp, #64]             // 16-byte Folded Spill
	add	x29, sp, #64
	stur	x0, [x29, #-24]                 // 8-byte Folded Spill
	stur	w1, [x29, #-16]                 // 4-byte Folded Spill
	stur	w2, [x29, #-12]                 // 4-byte Folded Spill
	stur	x3, [x29, #-8]                  // 8-byte Folded Spill
	subs	w8, w1, w2
	b.lt	.LBB1_2
	b	.LBB1_1
.LBB1_1:                                // %if.then
	mov	w8, wzr
	stur	w8, [x29, #-28]                 // 4-byte Folded Spill
	b	.LBB1_6
.LBB1_2:                                // %if.end
	ldur	w8, [x29, #-16]                 // 4-byte Folded Reload
	ldur	x10, [x29, #-24]                // 8-byte Folded Reload
	mov	w9, #12                         // =0xc
	smaddl	x8, w8, w9, x10
	str	x8, [sp, #16]                   // 8-byte Folded Spill
	ldr	w8, [x8, #4]
	str	w8, [sp, #28]                   // 4-byte Folded Spill
	mov	w0, wzr
	subs	w8, w8, #0
	str	w0, [sp, #32]                   // 4-byte Folded Spill
	b.le	.LBB1_5
	b	.LBB1_3
.LBB1_3:                                // %land.lhs.true
	ldr	x8, [sp, #16]                   // 8-byte Folded Reload
	ldrsh	w8, [x8, #8]
	mov	w0, wzr
	subs	w8, w8, #0
	str	w0, [sp, #32]                   // 4-byte Folded Spill
	b.le	.LBB1_5
	b	.LBB1_4
.LBB1_4:                                // %if.then6
	ldur	x9, [x29, #-8]                  // 8-byte Folded Reload
	ldr	w8, [sp, #28]                   // 4-byte Folded Reload
	add	w8, w8, #1
	mul	w1, w8, w8
	ldr	x8, [x9]
	ldr	x0, [x9, #8]
	blr	x8
	str	w0, [sp, #32]                   // 4-byte Folded Spill
	b	.LBB1_5
.LBB1_5:                                // %if.end14
	ldur	x3, [x29, #-8]                  // 8-byte Folded Reload
	ldur	w2, [x29, #-12]                 // 4-byte Folded Reload
	ldur	x0, [x29, #-24]                 // 8-byte Folded Reload
	ldur	w8, [x29, #-16]                 // 4-byte Folded Reload
	ldr	w9, [sp, #32]                   // 4-byte Folded Reload
	str	w9, [sp, #12]                   // 4-byte Folded Spill
	add	w1, w8, #1
	bl	visit
	ldr	w8, [sp, #12]                   // 4-byte Folded Reload
	add	w8, w8, w0
	stur	w8, [x29, #-28]                 // 4-byte Folded Spill
	b	.LBB1_6
.LBB1_6:                                // %return
	ldur	w0, [x29, #-28]                 // 4-byte Folded Reload
	ldp	x29, x30, [sp, #64]             // 16-byte Folded Reload
	add	sp, sp, #80
	ret
.Lfunc_end1:
	.size	visit, .Lfunc_end1-visit
                                        // -- End function
	.ident	"clang version 18.1.8"
	.section	".note.GNU-stack","",@progbits
