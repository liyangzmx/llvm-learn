; Nonnegative n. Array elements are ordinary aligned i32. Sum fits i32.
; The caller supplies a separate writable i32 for the number skipped.
define i32 @sumAndCount(ptr %a, i32 %n, ptr %skips) {
E:
  br label %H

H:
  %i = phi i32 [ 0, %E ], [ %next, %L ]
  %s = phi i32 [ 0, %E ], [ %carry, %L ]
  %c = phi i32 [ 0, %E ], [ %passed, %L ]
  %more = icmp slt i32 %i, %n
  br i1 %more, label %T, label %X

T:
  %k = zext i32 %i to i64
  %ptr = getelementptr i32, ptr %a, i64 %k
  %v = load i32, ptr %ptr, align 4
  %pos = icmp sgt i32 %v, 0
  br i1 %pos, label %P, label %N

P:
  %added = add i32 %s, %v
  br label %L

N:
  %inc = add i32 %c, 1
  br label %L

L:
  %carry = phi i32 [ %s, %N ], [ %added, %P ]
  %passed = phi i32 [ %inc, %N ], [ %c, %P ]
  %next = add i32 %i, 1
  br label %H

X:
  store i32 %c, ptr %skips, align 4
  ret i32 %s
}
