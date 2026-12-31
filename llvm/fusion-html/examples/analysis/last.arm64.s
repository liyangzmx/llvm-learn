	.section	__TEXT,__text,regular,pure_instructions
	.build_version macos, 15, 0
	.globl	_last                           ; -- Begin function last
	.p2align	2
_last:                                  ; @last
	.cfi_startproc
; %bb.0:                                ; %entry
	sub	sp, sp, #16
	.cfi_def_cfa_offset 16
	str	w0, [sp, #8]                    ; 4-byte Folded Spill
	mov	w8, #0                          ; =0x0
	str	w8, [sp, #12]                   ; 4-byte Folded Spill
	b	LBB0_1
LBB0_1:                                 ; %loop
                                        ; =>This Inner Loop Header: Depth=1
	ldr	w8, [sp, #12]                   ; 4-byte Folded Reload
	ldr	w10, [sp, #8]                   ; 4-byte Folded Reload
	add	w9, w8, #1
	subs	w10, w9, w10
	str	w9, [sp, #12]                   ; 4-byte Folded Spill
	str	w8, [sp, #4]                    ; 4-byte Folded Spill
	b.lt	LBB0_1
	b	LBB0_2
LBB0_2:                                 ; %exit
	ldr	w0, [sp, #4]                    ; 4-byte Folded Reload
	add	sp, sp, #16
	ret
	.cfi_endproc
                                        ; -- End function
.subsections_via_symbols
