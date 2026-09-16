# 附录 B 寻找线性独立解

算法 B.1 找出 $A\vec{x} \geqslant \vec{0}$ 的最大的线性独立解集合，并将它们表示为矩阵 B 的各行。

输入：一个 $M \times N$ 的矩阵 A。

输出：由 $A\vec{x}\geqslant\vec{0}$ 的各个线性独立解组成的矩阵B。

方法：算法以伪代码的方式在下面给出。请注意， $X[y]$ 表示矩阵 $X$ 的第 $y$ 行， $X[y: z]$ 表示矩阵 $X$ 的第 $y \sim z$ 行，而 $X[y: z][u: v]$ 表示矩阵 $X$ 中的第 $y \sim z$ 行及第 $u \sim v$ 列的方块。

<div class="mineru-algorithm" style="white-space: pre-wrap; font-family:monospace;">
$M = A^{T};$ $r_0 = 1;$ $c_{0} = 1;$ $B = I_{n\times n}; / ^{*}$ 一个 $n\times n$ 的单元矩阵*/
</div>

```txt
while ( true ) {
```

/\* 1. 使 $M[r_0: r' - 1][c_0: c' - 1]$ 为一个对角线元素为正的对角矩阵，并且满足 $M[r': n][c_0: m] = 0$ 。 $M[r': n]$ 为解。 $^*/$

<div class="mineru-algorithm" style="white-space: pre-wrap; font-family:monospace;">
$r' = r_0;$ $c' = c'_0;$
while (存在 $M[r][c] \neq 0$) 使得
    $r - r'$ 和 $c - c'$ 都 $\geqslant 0$) {
    通过行列互换，把中心点 $M[r][c]$ 移动到 $M[r'][c']$
    把 $B$ 中的第 $r$ 行和第 $r'$ 行互换；
    if ($M[r'][c'] &lt; 0$) {
        $M[r'] = -1 * M[r'];$ $B[r'] = -1 * B[r'];$
    }
    for ($row = r_0$ to $n$) {
        if ($row \neq r'$ and $M[row][c'] \neq 0$) {
            $u = -(M[row][c']/M[r'][c']);$ $M[row] = M[row] + u * M[r'];$ $B[row] = B[row] + u * B[r'];$
        }
    }
    $r' = r' + 1;$ $c' = c' + 1;$
}
</div>

/\* 2. 找出 $M[r': n]$ 之外的一个解，这个解一定是 $M[r_0: r' - 1][c_0: m]$ 的一个非负组合\*/
找出 $k_{r_0}, \ldots, k_{r'-1} \geqslant 0$ 使得 $k_{r_0} M[r_0][c': m] + \cdots + k_{r'-1} M[r' - 1][c': m] \geqslant 0;$

<div class="mineru-algorithm" style="white-space: pre-wrap; font-family:monospace;">
if (如果存在一个非平凡解, 比如 $k_r &gt; 0$) {
    $M[r] = k_{r_0}M[r_0] + \cdots + k_{r'-1}M[r' - 1]$;
    $NoMoreSoln = \textbf{false}$;
} else /* $M[r': n]$ 就是全部解 */
    $NoMoreSoln = \textbf{true}$;
</div>

<div class="mineru-algorithm" style="white-space: pre-wrap; font-family:monospace;">
/* 3. 使得 $M[r_0 : r_n - 1][c_0 : m] \geqslant 0$ */
if (NoMoreSoln) { /* 把解 $M[r' : n]$ 移动到 $M[r_0 : r_n - 1]$ */
    for ($r = r'$ to $n$)
        交换 $M$ 和 $B$ 中的行 $r$ 和 $r_0 + r - r'$;
    $r_n = r_0 + n - r' + 1;$}
else { /* 使用行相加的方法来找出更多的解 */
</div>

```lisp
\(r_n = n + 1\);
for (col = c' to m)
    if (存在 M[row][col] < 0 使得 row \(\geqslant r_0\))
        if (存在 M[r][col] > 0 使得 r \(\geqslant r_0\))
        { for (row = \(r_0\) to \(r_n - 1\))
            if (M[row][col] < 0) {
                u = \lceil (-M[row][col]/M[r][col]) \rceil\);
                M[row] = M[row] + u * M[r];
                B[row] = B[row] + u * B[r];
            }
        }
    else
        for (row = \(r_n - 1\) to \(r_0\) step -1)
            if (M[row][col] < 0) {
                \(r_n = r_n - 1\);
                把 M[row] 和 M[\(r_n\)] 对换;
                把 B[row] 和 B[\(r_n\)] 对换;
            }
}
```

<div class="mineru-algorithm" style="white-space: pre-wrap; font-family:monospace;">
/* 4. 使得 $M[r_0 : r_n - 1][1 : c_0 - 1] \geqslant 0$ */
for ( row = $r_0$ to $r_n - 1$ )
    for ( col = 1 to $c_0 - 1$ )
        if ( $M[row][col] &lt; 0$ ) {
            选取一个 $r$ 使得 $M[r][col] &gt; 0$ 且 $r &lt; r_0$;
            $u = \lceil (-M[row][col]/M[r][col]) \rceil$;
            $M[row] = M[row] + u * M[r]$;
            $B[row] = B[row] + u * B[r]$;
        }
    }
</div>

```c
/* 5. 如果有必要，对 M[r_n : n] 中的各行重复处理 */
if (NoMoreSoln or r_n > n or r_n == r_0) {
    从 B 中删除从 r_n 到 n 各行；
    return B;
}
else {
    c_n = m + 1;
    for ( col = m to 1 step -1 )
        if ( 不存在 M[r][col] > 0 使得 r < r_n ) {
            c_n = c_n - 1;
            交换 M 中的第 col 列和第 c_n 列;
        }
    r_0 = r_n;
    c_0 = c_n;
}
```