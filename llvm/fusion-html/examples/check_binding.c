#include <assert.h>
#include <stdio.h>

int score(int [][3], int);

int main(void) {
    for (int i = 0; i < 2; ++i) {
        int a[2][3] = {{10, 11, 12}, {20, 21, 22}};
        int result = score(a, i);
        printf("i=%d  result=%d  a[0][1]=%d\n", i, result, a[0][1]);
        assert(result == (i == 0 ? 23 : 42));
        assert(a[0][1] == 12 && a[1][1] == 21);
    }
    for (int x = -2; x <= 2; ++x)
        for (int y = -2; y <= 2; ++y)
            for (int i = 0; i < 2; ++i) {
                int a[][3] = {{0, x, 0}, {0, y, 0}};
                int result = score(a, i);
                assert(result == (i == 0 ? 2 * x + 1 : 2 * y));
                assert(a[0][1] == x + 1 && a[1][1] == y);
            }
    return 0;
}
