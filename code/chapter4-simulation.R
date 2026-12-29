sim.moran.rand <- function(rn, cn, rpl, pvalue = 0.05) {
  stopifnot(rn >= 2, cn >= 2, rn * cn >= 5, rpl >= 1,
            rpl == trunc(rpl), pvalue > 0, pvalue < 1)
  w <- spdep::nb2listw(spdep::cell2nb(rn, cn), style = "W")
  morans <- numeric(rpl)
  reject <- logical(rpl)

  for (i in seq_len(rpl)) {
    y <- rnorm(rn * cn)
    test <- spdep::moran.test(y, w, randomisation = TRUE, alternative = "two.sided")
    morans[i] <- test$estimate[1]
    reject[i] <- test$p.value < pvalue
  }

  list(morans = morans, rejected = sum(reject), rej = mean(reject))
}
