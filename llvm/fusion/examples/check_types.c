// Check observable effects without assuming a particular instruction order.
#include <assert.h>
#include <stdio.h>

int read_at(const int *, int);
void write_at(int *, int, int);
void bump(int *, int *);
double after(int, int);
double before(int, int);
int row_item(const int [][3], int);
int indirect_item(const int *[3], int);

int main(void) {
    const int initial[] = {3, -2, 0, 5};
    for (int i = 0; i < 4; ++i) {
        int a[] = {3, -2, 0, 5};
        int slot = i;
        assert(read_at(a, i) == initial[i]);
        bump(a, &slot);
        assert(slot == i + 1);
        for (int j = 0; j < 4; ++j)
            assert(a[j] == initial[j] + (j == i ? 2 : 0));
        if (i == 1) printf("slot=1: %d -> %d, slot=%d\n", initial[i], a[i], slot);
        write_at(a, i, 7);
        for (int j = 0; j < 4; ++j)
            assert(a[j] == (j == i ? 7 : initial[j]));
    }
    const int matrix[][3] = {{10, 11, 12}, {20, 21, 22}, {30, 31, 32}};
    const int *rows[3] = {matrix[2], matrix[0], matrix[1]};
    for (int r = 0; r < 3; ++r) {
        assert(row_item(matrix, r) == 10 * (r + 1) + 1);
        assert(indirect_item(rows, r) == 10 * ((r + 2) % 3 + 1) + 1);
    }
    for (int x = -9; x <= 9; ++x) {
        int truncated = x < 0 ? -((-x) / 2) : x / 2;
        assert(after(x, 2) == truncated);
        assert(before(x, 2) == x * 0.5);
    }
    printf("5/2: %.1f %.1f | row=1: %d %d\n",
           after(5, 2), before(5, 2), row_item(matrix, 1), indirect_item(rows, 1));
    return 0;
}
