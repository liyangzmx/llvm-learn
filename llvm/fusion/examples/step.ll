define i32 @step(i32 %s, i32 %x) {
entry:
  %pos = icmp sgt i32 %x, 0
  br i1 %pos, label %add, label %join
add:
  %y = add nsw i32 %s, %x
  br label %join
join:
  %r = phi i32 [ %s, %entry ], [ %y, %add ]
  ret i32 %r
}
