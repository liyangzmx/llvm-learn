; ModuleID = '<stdin>'
source_filename = "examples/visit.c"
target datalayout = "e-m:e-i8:8:32-i16:16:32-i64:64-i128:128-n32:64-S128"
target triple = "aarch64-unknown-linux-gnu"

%struct.Counter = type { i32, i32 }
%struct.Item = type { i8, i32, i16 }
%struct.Action = type { ptr, ptr }

; Function Attrs: noinline nounwind
define dso_local i32 @deposit(ptr noundef %c, i32 noundef %delta) #0 {
entry:
  %calls = getelementptr inbounds %struct.Counter, ptr %c, i32 0, i32 1
  %0 = load i32, ptr %calls, align 4
  %add = add nsw i32 %0, 1
  store i32 %add, ptr %calls, align 4
  %total = getelementptr inbounds %struct.Counter, ptr %c, i32 0, i32 0
  %1 = load i32, ptr %total, align 4
  %add1 = add nsw i32 %1, %delta
  store i32 %add1, ptr %total, align 4
  %total2 = getelementptr inbounds %struct.Counter, ptr %c, i32 0, i32 0
  %2 = load i32, ptr %total2, align 4
  ret i32 %2
}

; Function Attrs: noinline nounwind
define dso_local i32 @visit(ptr noundef %a, i32 noundef %i, i32 noundef %n, ptr noundef %action) #0 {
entry:
  %cmp = icmp sge i32 %i, %n
  br i1 %cmp, label %if.then, label %if.end

if.then:                                          ; preds = %entry
  br label %return

if.end:                                           ; preds = %entry
  %idxprom = sext i32 %i to i64
  %arrayidx = getelementptr inbounds %struct.Item, ptr %a, i64 %idxprom
  %value = getelementptr inbounds %struct.Item, ptr %arrayidx, i32 0, i32 1
  %0 = load i32, ptr %value, align 4
  %cmp1 = icmp sgt i32 %0, 0
  br i1 %cmp1, label %land.lhs.true, label %if.end14

land.lhs.true:                                    ; preds = %if.end
  %idxprom2 = sext i32 %i to i64
  %arrayidx3 = getelementptr inbounds %struct.Item, ptr %a, i64 %idxprom2
  %count = getelementptr inbounds %struct.Item, ptr %arrayidx3, i32 0, i32 2
  %1 = load i16, ptr %count, align 4
  %conv = sext i16 %1 to i32
  %cmp4 = icmp sgt i32 %conv, 0
  br i1 %cmp4, label %if.then6, label %if.end14

if.then6:                                         ; preds = %land.lhs.true
  %idxprom7 = sext i32 %i to i64
  %arrayidx8 = getelementptr inbounds %struct.Item, ptr %a, i64 %idxprom7
  %value9 = getelementptr inbounds %struct.Item, ptr %arrayidx8, i32 0, i32 1
  %2 = load i32, ptr %value9, align 4
  %add = add nsw i32 %2, 1
  %idxprom10 = sext i32 %i to i64
  %arrayidx11 = getelementptr inbounds %struct.Item, ptr %a, i64 %idxprom10
  %value12 = getelementptr inbounds %struct.Item, ptr %arrayidx11, i32 0, i32 1
  %3 = load i32, ptr %value12, align 4
  %add13 = add nsw i32 %3, 1
  %mul = mul nsw i32 %add, %add13
  %run = getelementptr inbounds %struct.Action, ptr %action, i32 0, i32 0
  %4 = load ptr, ptr %run, align 8
  %env = getelementptr inbounds %struct.Action, ptr %action, i32 0, i32 1
  %5 = load ptr, ptr %env, align 8
  %call = call i32 %4(ptr noundef %5, i32 noundef %mul) #1
  br label %if.end14

if.end14:                                         ; preds = %if.then6, %land.lhs.true, %if.end
  %here.0 = phi i32 [ %call, %if.then6 ], [ 0, %land.lhs.true ], [ 0, %if.end ]
  %add15 = add nsw i32 %i, 1
  %call16 = call i32 @visit(ptr noundef %a, i32 noundef %add15, i32 noundef %n, ptr noundef %action) #1
  %add17 = add nsw i32 %here.0, %call16
  br label %return

return:                                           ; preds = %if.end14, %if.then
  %retval.0 = phi i32 [ 0, %if.then ], [ %add17, %if.end14 ]
  ret i32 %retval.0
}

attributes #0 = { noinline nounwind "frame-pointer"="non-leaf" "no-builtins" "no-trapping-math"="true" "stack-protector-buffer-size"="8" "target-cpu"="generic" "target-features"="+fp-armv8,+neon,+v8a,-fmv" }
attributes #1 = { nobuiltin "no-builtins" }

!llvm.module.flags = !{!0, !1, !2, !3}
!llvm.ident = !{!4}

!0 = !{i32 1, !"wchar_size", i32 4}
!1 = !{i32 8, !"PIC Level", i32 2}
!2 = !{i32 7, !"PIE Level", i32 2}
!3 = !{i32 7, !"frame-pointer", i32 1}
!4 = !{!"clang version 18.1.8"}
